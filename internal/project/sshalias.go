package project

import (
	"context"
	"net"
	"net/url"
	"os/exec"
	"regexp"
	"strings"
)

// safeSSHHost is what may be handed to ssh. The host comes from a
// repository's git config, and `ssh -G` evaluates the user's own
// `Match exec` rules with it, so nothing a shell could interpret and
// nothing that reads as a flag gets through.
var safeSSHHost = regexp.MustCompile(`^[A-Za-z0-9._][A-Za-z0-9._-]*$`)

// sshHostname is a package var so tests don't depend on the SSH config of
// whoever runs them.
var sshHostname = lookupSSHHostname

// CanonicalRemote is NormalizeRemote for a remote as it is configured on
// this machine: for an SSH remote, a host alias from ~/.ssh/config (such
// as "github.com-work") is first replaced with the hostname it stands for,
// so every developer's spelling of a repository matches the same project.
// HTTPS and other remotes are only normalized.
//
// If the alias can't be resolved, the host is kept as written.
func CanonicalRemote(ctx context.Context, remote string) (string, error) {
	canonical, err := NormalizeRemote(remote)
	if err != nil {
		return "", err
	}
	alias, ok := sshRemoteHost(strings.TrimSpace(remote))
	if !ok {
		return canonical, nil
	}

	host := alias
	if safeSSHHost.MatchString(alias) {
		// An IP address is where ssh connects, not a name anyone would
		// register a project under.
		if resolved, err := sshHostname(ctx, alias); err == nil && resolved != "" && net.ParseIP(resolved) == nil {
			host = resolved
		}
	}
	host = strings.ToLower(host)
	// GitHub's endpoint for SSH over port 443.
	if host == "ssh.github.com" {
		host = "github.com"
	}

	_, path, _ := strings.Cut(canonical, "/")
	return host + "/" + path, nil
}

// sshRemoteHost returns the host of an SSH remote exactly as written
// (ssh matches Host entries case-sensitively), and false for any other
// kind of remote. It expects a remote NormalizeRemote has accepted.
func sshRemoteHost(remote string) (string, bool) {
	if strings.Contains(remote, "://") {
		u, err := url.Parse(remote)
		if err != nil || (u.Scheme != "ssh" && u.Scheme != "git+ssh" && u.Scheme != "ssh+git") {
			return "", false
		}
		return u.Hostname(), true
	}
	// SCP-like: [user@]host:path
	if at := strings.Index(remote, "@"); at >= 0 {
		remote = remote[at+1:]
	}
	host, _, found := strings.Cut(remote, ":")
	return host, found
}

// lookupSSHHostname asks ssh what host it would really connect to. -G
// only prints the resolved configuration; it opens no connection.
func lookupSSHHostname(ctx context.Context, host string) (string, error) {
	ctx, cancel := context.WithTimeout(ctx, gitCommandTimeout)
	defer cancel()

	out, err := exec.CommandContext(ctx, "ssh", "-G", "--", host).Output() // #nosec G204 -- host is restricted to safeSSHHost's characters
	if err != nil {
		return "", err
	}
	for _, line := range strings.Split(string(out), "\n") {
		if value, ok := strings.CutPrefix(strings.TrimSpace(line), "hostname "); ok {
			return value, nil
		}
	}
	return "", nil
}
