package auth

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"os"
	"time"

	"github.com/devminified/carryon/internal/api"
)

// ErrDeviceExpired means nobody approved the code in time.
var ErrDeviceExpired = errors.New("the code expired before it was approved — run `carryon login --device` again")

// pollWait is swappable so tests don't sit through real intervals.
var pollWait = func(ctx context.Context, d time.Duration) error {
	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-time.After(d):
		return nil
	}
}

// LoginDevice is Login for a machine with no browser (issue #62). The PKCE
// pair is made here and only the challenge leaves; the developer approves on
// another device, and the auth code that sign-in produces comes back by
// polling. show is told where to go and which code to type.
func (p *Provider) LoginDevice(ctx context.Context, show func(verificationURL, userCode string)) error {
	pair, err := newPKCEPair()
	if err != nil {
		return err
	}
	hostname, err := os.Hostname()
	if err != nil || hostname == "" {
		hostname = "unknown"
	}
	if len(hostname) > 100 {
		hostname = hostname[:100]
	}

	client := api.NewClient(p.client.baseURL, p.client.apiKey)
	start, err := client.StartDeviceLogin(ctx, pair.challenge, hostname)
	if err != nil {
		return fmt.Errorf("login: %w", err)
	}
	show(start.VerificationURL, start.UserCode)

	code, err := waitForApproval(ctx, client, start)
	if err != nil {
		return err
	}
	sess, err := p.client.exchangeCode(ctx, code, pair.verifier)
	if err != nil {
		return fmt.Errorf("exchanging code for session: %w", err)
	}
	return p.adopt(sess)
}

// waitForApproval polls until the login is approved. A network blip or a
// server error is retried; a refusal of the request itself is not.
func waitForApproval(ctx context.Context, client *api.Client, start *api.DeviceLogin) (string, error) {
	interval := time.Duration(max(start.Interval, 1)) * time.Second
	deadline := time.Now().Add(time.Duration(start.ExpiresIn) * time.Second)
	for time.Now().Before(deadline) {
		if err := pollWait(ctx, interval); err != nil {
			return "", fmt.Errorf("login: %w", err)
		}
		poll, err := client.PollDeviceLogin(ctx, start.DeviceSecret)
		var apiErr *api.Error
		if errors.As(err, &apiErr) && apiErr.StatusCode < 500 && apiErr.StatusCode != http.StatusTooManyRequests {
			return "", fmt.Errorf("login: %w", err)
		}
		if err != nil {
			continue
		}
		switch poll.Status {
		case api.DeviceApproved:
			return poll.AuthCode, nil
		case api.DeviceExpired:
			return "", ErrDeviceExpired
		}
	}
	return "", ErrDeviceExpired
}
