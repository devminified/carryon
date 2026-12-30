package project

import (
	"context"
	"errors"
	"os/exec"
	"testing"
)

// fakeSSH replaces the ssh lookup with a fixed alias table and records
// every host it was asked about.
func fakeSSH(t *testing.T, aliases map[string]string, lookupErr error) *[]string {
	t.Helper()
	var asked []string
	original := sshHostname
	t.Cleanup(func() { sshHostname = original })
	sshHostname = func(_ context.Context, host string) (string, error) {
		asked = append(asked, host)
		if lookupErr != nil {
			return "", lookupErr
		}
		if resolved, ok := aliases[host]; ok {
			return resolved, nil
		}
		return host, nil // ssh echoes a host it has no entry for
	}
	return &asked
}

func TestCanonicalRemote(t *testing.T) {
	aliases := map[string]string{
		"github.com-Work": "github.com",
		"gh":              "GitHub.com",
		"vpn-git":         "10.0.0.7",
		"gh443":           "ssh.github.com",
	}
	tests := []struct{ name, remote, want string }{
		{"scp-like alias", "git@github.com-Work:Org/Repo.git", "github.com/org/repo"},
		{"alias without a user", "gh:org/repo", "github.com/org/repo"},
		{"ssh URL with a port", "ssh://git@github.com-Work:22/org/repo.git", "github.com/org/repo"},
		{"plain host", "git@github.com:org/repo.git", "github.com/org/repo"},
		{"port 443 endpoint", "ssh://git@ssh.github.com:443/org/repo.git", "github.com/org/repo"},
		{"alias for the port 443 endpoint", "git@gh443:org/repo", "github.com/org/repo"},
		{"resolves to an IP address", "git@vpn-git:org/repo", "vpn-git/org/repo"},
		{"https is left alone", "https://github.com-Work/org/repo.git", "github.com-work/org/repo"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			fakeSSH(t, aliases, nil)
			got, err := CanonicalRemote(context.Background(), tt.remote)
			if err != nil || got != tt.want {
				t.Errorf("CanonicalRemote(%q) = %q, %v; want %q", tt.remote, got, err, tt.want)
			}
		})
	}
}

func TestCanonicalRemoteKeepsTheHostWhenSSHFails(t *testing.T) {
	fakeSSH(t, nil, errors.New("ssh: not found"))
	got, err := CanonicalRemote(context.Background(), "git@github.com-work:org/repo")
	if err != nil || got != "github.com-work/org/repo" {
		t.Errorf("CanonicalRemote() = %q, %v", got, err)
	}
}

func TestCanonicalRemoteNeverPassesAnUnsafeHostToSSH(t *testing.T) {
	asked := fakeSSH(t, nil, nil)
	for _, remote := range []string{
		"git@-oProxyCommand=id:org/repo",
		"git@host;id:org/repo",
		"git@$(id):org/repo",
		"git@`id`:org/repo",
		"git@two words:org/repo",
	} {
		if _, err := CanonicalRemote(context.Background(), remote); err != nil {
			t.Errorf("CanonicalRemote(%q) error = %v", remote, err)
		}
	}
	if len(*asked) != 0 {
		t.Errorf("ssh was asked about %q", *asked)
	}
}

func TestCanonicalRemoteRejectsWhatNormalizeRemoteRejects(t *testing.T) {
	asked := fakeSSH(t, nil, nil)
	for _, remote := range []string{"", "not-a-remote", `C:\repos\x`} {
		if _, err := CanonicalRemote(context.Background(), remote); err == nil {
			t.Errorf("CanonicalRemote(%q) = nil error", remote)
		}
	}
	if len(*asked) != 0 {
		t.Errorf("ssh was asked about %q", *asked)
	}
}

// The one test that runs the real ssh, to prove the flags and the output
// format. A .invalid host matches no alias, so it comes back unchanged.
func TestLookupSSHHostnameAgainstRealSSH(t *testing.T) {
	if _, err := exec.LookPath("ssh"); err != nil {
		t.Skipf("ssh not installed: %v", err)
	}
	got, err := lookupSSHHostname(context.Background(), "no-such-host.invalid")
	if err != nil || got != "no-such-host.invalid" {
		t.Errorf("lookupSSHHostname() = %q, %v", got, err)
	}
}

func TestResolveRemoteResolvesAnSSHAlias(t *testing.T) {
	fakeSSH(t, map[string]string{"github.com-work": "github.com"}, nil)
	dir := t.TempDir()
	initRepo(t, dir)
	addRemote(t, dir, "origin", "git@github.com-work:devminified/acme-api.git")

	got, err := ResolveRemote(context.Background(), dir)
	if err != nil || got != "github.com/devminified/acme-api" {
		t.Errorf("ResolveRemote() = %q, %v", got, err)
	}
}
