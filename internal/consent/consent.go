// Package consent implements CO-309's laptop-side rule: the agent uploads
// nothing for a developer who hasn't accepted the current data policy. The
// upload Edge Functions enforce the same rule; this gate is what also stops
// code snapshots, which are pushed to the git remote without passing
// through the server.
package consent

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"sync"
	"time"

	"github.com/devminified/carryon/internal/agent"
)

// MarkerFile, under ~/.carryon, exists while uploads are held for consent.
// `carryon status` reads it.
const MarkerFile = "consent-required"

// ErrRequired is what Upload returns while consent is missing. It is
// deliberately retryable (not agent.ErrFatal): held sessions upload on
// their own once the developer accepts.
var ErrRequired = errors.New("data policy not accepted — run `carryon login`")

// cacheTTL bounds how long a "yes" is trusted, and so how long the agent
// can keep pushing snapshots after a new policy version is published.
const cacheTTL = 5 * time.Minute

// Config configures a Gate. Inner and Accepted are required.
type Config struct {
	Inner agent.Uploader
	// Accepted reports whether the current policy version is accepted.
	Accepted func(ctx context.Context) (bool, error)
	// MarkerPath is where to write MarkerFile. Optional.
	MarkerPath string

	now func() time.Time
}

// Gate is an agent.Uploader that only calls Inner for a consenting developer.
type Gate struct {
	cfg Config

	mu           sync.Mutex
	trustedUntil time.Time
	warned       bool
}

// New returns a Gate.
func New(cfg Config) *Gate {
	if cfg.Inner == nil || cfg.Accepted == nil {
		panic("consent: Inner and Accepted are required")
	}
	if cfg.now == nil {
		cfg.now = time.Now
	}
	return &Gate{cfg: cfg}
}

// Upload implements agent.Uploader. A failed lookup holds the upload too.
func (g *Gate) Upload(ctx context.Context, session agent.Session) error {
	if err := g.check(ctx); err != nil {
		return err
	}
	return g.cfg.Inner.Upload(ctx, session)
}

func (g *Gate) check(ctx context.Context) error {
	g.mu.Lock()
	defer g.mu.Unlock()
	if g.cfg.now().Before(g.trustedUntil) {
		return nil
	}

	accepted, err := g.cfg.Accepted(ctx)
	if err != nil {
		return agent.ClassifyError(fmt.Errorf("consent: checking data policy acceptance: %w", err))
	}
	if !accepted {
		if !g.warned {
			slog.Warn("uploads are held: " + ErrRequired.Error())
			g.warned = true
		}
		g.setMarker(true)
		return ErrRequired
	}

	g.warned = false
	g.trustedUntil = g.cfg.now().Add(cacheTTL)
	g.setMarker(false)
	return nil
}

// setMarker is best-effort: the marker only informs `carryon status`.
func (g *Gate) setMarker(required bool) {
	if g.cfg.MarkerPath == "" {
		return
	}
	var err error
	if required {
		if err = os.MkdirAll(filepath.Dir(g.cfg.MarkerPath), 0o700); err == nil {
			err = os.WriteFile(g.cfg.MarkerPath, nil, 0o600)
		}
	} else if err = os.Remove(g.cfg.MarkerPath); errors.Is(err, os.ErrNotExist) {
		err = nil
	}
	if err != nil {
		slog.Warn("consent: updating status marker", "error", err)
	}
}
