package consent

import (
	"context"
	"errors"
	"net/http"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/devminified/carryon/internal/agent"
	"github.com/devminified/carryon/internal/api"
)

type countingUploader struct{ calls int }

func (u *countingUploader) Upload(context.Context, agent.Session) error {
	u.calls++
	return nil
}

func TestGateHoldsUploadsUntilAccepted(t *testing.T) {
	inner := &countingUploader{}
	marker := filepath.Join(t.TempDir(), MarkerFile)
	accepted := false
	g := New(Config{
		Inner:      inner,
		Accepted:   func(context.Context) (bool, error) { return accepted, nil },
		MarkerPath: marker,
	})

	err := g.Upload(context.Background(), agent.Session{})
	if !errors.Is(err, ErrRequired) || errors.Is(err, agent.ErrFatal) {
		t.Fatalf("Upload() = %v, want a retryable ErrRequired", err)
	}
	if inner.calls != 0 {
		t.Fatalf("Inner called %d times without consent", inner.calls)
	}
	if _, err := os.Stat(marker); err != nil {
		t.Fatalf("marker not written: %v", err)
	}

	accepted = true
	if err := g.Upload(context.Background(), agent.Session{}); err != nil {
		t.Fatalf("Upload() after accepting = %v", err)
	}
	if inner.calls != 1 {
		t.Fatalf("Inner called %d times, want 1", inner.calls)
	}
	if _, err := os.Stat(marker); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("marker not removed: %v", err)
	}
}

func TestGateRechecksAfterTheCacheExpires(t *testing.T) {
	inner := &countingUploader{}
	now := time.Now()
	accepted := true
	g := New(Config{
		Inner:    inner,
		Accepted: func(context.Context) (bool, error) { return accepted, nil },
		now:      func() time.Time { return now },
	})
	if err := g.Upload(context.Background(), agent.Session{}); err != nil {
		t.Fatalf("Upload() = %v", err)
	}

	accepted = false // a new policy version was published
	now = now.Add(cacheTTL + time.Second)
	if err := g.Upload(context.Background(), agent.Session{}); !errors.Is(err, ErrRequired) {
		t.Fatalf("Upload() = %v, want ErrRequired", err)
	}
	if inner.calls != 1 {
		t.Fatalf("Inner called %d times, want 1", inner.calls)
	}
}

func TestGateHoldsUploadsWhenTheLookupFails(t *testing.T) {
	inner := &countingUploader{}
	g := New(Config{
		Inner: inner,
		Accepted: func(context.Context) (bool, error) {
			return false, &api.Error{StatusCode: http.StatusBadGateway}
		},
	})
	err := g.Upload(context.Background(), agent.Session{})
	if err == nil || errors.Is(err, agent.ErrFatal) || inner.calls != 0 {
		t.Fatalf("Upload() = %v (inner calls %d), want a retryable error and no upload", err, inner.calls)
	}
}
