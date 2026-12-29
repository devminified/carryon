package main

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/spf13/cobra"

	"github.com/devminified/carryon/internal/api"
)

func TestPromptConsent(t *testing.T) {
	cases := []struct {
		name         string
		accepted     bool
		input        string
		wantErr      bool
		wantRecorded bool
		wantNotice   bool
	}{
		{name: "typing yes records it", input: "yes\n", wantRecorded: true, wantNotice: true},
		{name: "y is not enough", input: "y\n", wantErr: true, wantNotice: true},
		{name: "enter declines", input: "\n", wantErr: true, wantNotice: true},
		{name: "closed input declines", input: "", wantErr: true, wantNotice: true},
		{name: "already accepted asks nothing", accepted: true},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			recorded := false
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if strings.HasSuffix(r.URL.Path, "/record-consent") {
					recorded = true
					return
				}
				w.Header().Set("Content-Type", "application/json")
				if tc.accepted {
					_, _ = w.Write([]byte(`{"policyVersion":2,"notice":"the notice","accepted":true}`))
					return
				}
				_, _ = w.Write([]byte(`{"policyVersion":2,"notice":"the notice","accepted":false}`))
			}))
			defer server.Close()

			var out bytes.Buffer
			cmd := &cobra.Command{}
			cmd.SetContext(t.Context())
			cmd.SetOut(&out)
			cmd.SetIn(strings.NewReader(tc.input))

			err := promptConsent(cmd, api.NewClient(server.URL, "anon"), "token", filepath.Join(t.TempDir(), "marker"))
			if (err != nil) != tc.wantErr {
				t.Fatalf("promptConsent() error = %v, wantErr %v", err, tc.wantErr)
			}
			if recorded != tc.wantRecorded {
				t.Errorf("recorded = %v, want %v", recorded, tc.wantRecorded)
			}
			if strings.Contains(out.String(), "the notice") != tc.wantNotice {
				t.Errorf("output = %q, wantNotice %v", out.String(), tc.wantNotice)
			}
		})
	}
}
