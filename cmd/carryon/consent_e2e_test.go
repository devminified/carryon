package main

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/devminified/carryon/internal/agent"
	"github.com/devminified/carryon/internal/api"
	"github.com/devminified/carryon/internal/consent"
	"github.com/devminified/carryon/internal/pull"
	"github.com/devminified/carryon/internal/upload"
)

// e2eAcceptConsent accepts the current data policy (CO-309) for a test
// user, which every test that uploads now needs.
func e2eAcceptConsent(t *testing.T, client *api.Client, token string) {
	t.Helper()
	current, err := client.GetConsent(context.Background(), token)
	if err != nil {
		t.Fatalf("GetConsent() error = %v", err)
	}
	if current.Accepted {
		return
	}
	if err := client.RecordConsent(context.Background(), token, current.PolicyVersion); err != nil {
		t.Fatalf("RecordConsent() error = %v", err)
	}
}

// CO-309's "no consent means no uploads", against a real stack. Uses a
// brand-new user so no other test can have accepted for them.
func TestNoConsentMeansNoUploadsAgainstLocalSupabase(t *testing.T) {
	aliToken, err := passwordGrantToken(e2eAliEmail, e2ePassword)
	if err != nil {
		t.Skipf("local Supabase not reachable (run `supabase start` first): %v", err)
	}
	if _, err := (&http.Client{Timeout: 3 * time.Second}).Get(e2eAPIURL + "/functions/v1/"); err != nil {
		t.Skipf("local Supabase Edge Functions not served (run `supabase functions serve` too): %v", err)
	}

	ctx := context.Background()
	client := api.NewClient(e2eAPIURL, e2eAnonKey)

	email := fmt.Sprintf("consent-%d@test.local", time.Now().UnixNano())
	status, created := e2eStorageAdmin(t, http.MethodPost, "/auth/v1/admin/users",
		bytes.NewReader(mustJSON(t, map[string]any{"email": email, "password": e2ePassword, "email_confirm": true})))
	userID, _ := created["id"].(string)
	if status >= 300 || userID == "" {
		t.Fatalf("creating a test user: HTTP %d %v", status, created)
	}

	remote := fmt.Sprintf("github.com/devminified/e2e-consent-%d", time.Now().UnixNano())
	proj, err := e2eRegisterProject(t, ctx, client, aliToken, "e2e-consent-test", remote)
	if err != nil {
		t.Fatalf("RegisterProject() error = %v", err)
	}
	t.Cleanup(func() {
		e2ePsql(t, fmt.Sprintf("delete from sessions where project_id = '%s';", proj.ID))
		e2ePsql(t, fmt.Sprintf("delete from project_members where project_id = '%s';", proj.ID))
		e2ePsql(t, fmt.Sprintf("delete from audit_log where project_id = '%s';", proj.ID))
		e2ePsql(t, fmt.Sprintf("delete from projects where id = '%s';", proj.ID))
		e2ePsql(t, fmt.Sprintf("delete from auth.users where id = '%s';", userID))
	})
	e2ePsql(t, fmt.Sprintf(
		"insert into project_members (project_id, user_id, role) values ('%s', '%s', 'resumer');", proj.ID, userID))

	token, err := passwordGrantToken(email, e2ePassword)
	if err != nil {
		t.Fatalf("password grant for the new user: %v", err)
	}

	root := t.TempDir()
	sessionID, err := pull.NewSessionID()
	if err != nil {
		t.Fatalf("generating session id: %v", err)
	}
	transcriptPath := filepath.Join(root, sessionID+".jsonl")
	line := fmt.Sprintf(`{"sessionId":%q,"cwd":%q,"type":"user","message":{"text":"hello"}}`+"\n", sessionID, root)
	if err := os.WriteFile(transcriptPath, []byte(line), 0o600); err != nil {
		t.Fatalf("writing transcript fixture: %v", err)
	}
	session := agent.Session{ID: sessionID, Cwd: root, TranscriptPath: transcriptPath, ProjectID: proj.ID, Final: true}

	newUploader := func() *upload.Uploader {
		u, err := upload.New(upload.Config{
			ClientSource: func() (*api.Client, error) { return client, nil },
			TokenSource:  func(context.Context) (string, error) { return token, nil },
			StateDir:     t.TempDir(),
		})
		if err != nil {
			t.Fatalf("upload.New() error = %v", err)
		}
		return u
	}
	sessionRows := func() string {
		var n string
		e2eQueryRow(t, fmt.Sprintf("select count(*) from sessions where id = '%s';", sessionID), &n)
		return n
	}

	// The server refuses even an agent with no gate (an older binary).
	err = newUploader().Upload(ctx, session)
	var apiErr *api.Error
	if !errors.As(err, &apiErr) || apiErr.Code != api.CodeConsentRequired {
		t.Fatalf("Upload() without consent = %v, want %s", err, api.CodeConsentRequired)
	}
	if errors.Is(err, agent.ErrFatal) {
		t.Errorf("Upload() without consent = %v, want it retryable", err)
	}

	gate := consent.New(consent.Config{
		Inner: newUploader(),
		Accepted: func(ctx context.Context) (bool, error) {
			current, err := client.GetConsent(ctx, token)
			if err != nil {
				return false, err
			}
			return current.Accepted, nil
		},
	})
	if err := gate.Upload(ctx, session); !errors.Is(err, consent.ErrRequired) {
		t.Fatalf("gated Upload() without consent = %v, want ErrRequired", err)
	}
	if got := sessionRows(); got != "0" {
		t.Fatalf("session rows without consent = %s, want 0", got)
	}

	e2eAcceptConsent(t, client, token)
	if err := gate.Upload(ctx, session); err != nil {
		t.Fatalf("gated Upload() after accepting = %v", err)
	}
	if got := sessionRows(); got != "1" {
		t.Fatalf("session rows after accepting = %s, want 1", got)
	}
}
