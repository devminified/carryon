package main

import (
	"bytes"
	"context"
	"net/http"
	"testing"
	"time"

	"github.com/devminified/carryon/internal/api"
)

// Issue #62's server side against a real stack. The GitHub sign-in between
// "approve" and the auth code can't be driven from a test, so the code here
// is a stand-in; the exchange itself is Supabase Auth's own.
func TestDeviceLoginAgainstLocalSupabase(t *testing.T) {
	ali, err := passwordGrantToken(e2eAliEmail, e2ePassword)
	if err != nil {
		t.Skipf("local Supabase not reachable (run `supabase start` first): %v", err)
	}
	sara, err := passwordGrantToken(e2eSaraEmail, e2ePassword)
	if err != nil {
		t.Fatalf("password grant for sara: %v", err)
	}

	ctx := context.Background()
	client := api.NewClient(e2eAPIURL, e2eAnonKey)
	start, err := client.StartDeviceLogin(ctx, "0123456789012345678901234567890123456789012", "e2e-box")
	if apiErr, ok := err.(*api.Error); ok && apiErr.Code == "not_configured" {
		t.Skip("WEB_APP_URL is not set for the local functions")
	}
	if err != nil {
		t.Skipf("local Supabase Edge Functions not served: %v", err)
	}

	poll := func() *api.DevicePoll {
		t.Helper()
		p, err := client.PollDeviceLogin(ctx, start.DeviceSecret)
		if err != nil {
			t.Fatalf("PollDeviceLogin() error = %v", err)
		}
		return p
	}
	call := func(function, token string, body map[string]any) int {
		t.Helper()
		req, err := http.NewRequest(http.MethodPost, e2eAPIURL+"/functions/v1/"+function, bytes.NewReader(mustJSON(t, body)))
		if err != nil {
			t.Fatal(err)
		}
		req.Header.Set("apikey", e2eAnonKey)
		req.Header.Set("Authorization", "Bearer "+token)
		res, err := (&http.Client{Timeout: 10 * time.Second}).Do(req)
		if err != nil {
			t.Fatalf("%s: %v", function, err)
		}
		_ = res.Body.Close()
		return res.StatusCode
	}

	if got := poll().Status; got != api.DevicePending {
		t.Fatalf("status before approval = %q", got)
	}
	// Someone with only the anon key can neither look nor approve.
	body := map[string]any{"userCode": start.UserCode, "authCode": "stand-in"}
	for _, function := range []string{"get-device-login", "approve-device-login"} {
		if status := call(function, e2eAnonKey, body); status != http.StatusUnauthorized {
			t.Errorf("%s with the anon key: HTTP %d, want 401", function, status)
		}
	}
	if status := call("get-device-login", ali, body); status != http.StatusOK {
		t.Fatalf("get-device-login: HTTP %d", status)
	}
	if status := call("approve-device-login", ali, body); status != http.StatusOK {
		t.Fatalf("approve-device-login: HTTP %d", status)
	}
	second := map[string]any{"userCode": start.UserCode, "authCode": "another"}
	if status := call("approve-device-login", sara, second); status != http.StatusNotFound {
		t.Errorf("second approval: HTTP %d, want 404", status)
	}
	if p := poll(); p.Status != api.DeviceApproved || p.AuthCode != "stand-in" {
		t.Errorf("after approval: status %q, code matches: %v", p.Status, p.AuthCode == "stand-in")
	}
}
