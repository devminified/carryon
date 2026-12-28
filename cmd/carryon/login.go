package main

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/spf13/cobra"

	"github.com/devminified/carryon/internal/api"
	"github.com/devminified/carryon/internal/auth"
	"github.com/devminified/carryon/internal/config"
	"github.com/devminified/carryon/internal/consent"
)

func newLoginCmd() *cobra.Command {
	cmd := &cobra.Command{
		Use:   "login",
		Short: "Log in with GitHub",
		RunE:  runLogin,
	}
	cmd.Flags().Bool("device", false, "sign in by approving a code on another device (SSH and headless machines)")
	return cmd
}

func newLogoutCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "logout",
		Short: "Log out and remove the stored session",
		RunE:  runLogout,
	}
}

func loadAuthProvider() (*auth.Provider, error) {
	cfg, err := config.Load()
	if err != nil {
		if errors.Is(err, config.ErrNotConfigured) {
			return nil, fmt.Errorf("%w (see README for how to point carryon at a Supabase project)", err)
		}
		return nil, err
	}
	return auth.NewProvider(cfg)
}

func runLogin(cmd *cobra.Command, args []string) error {
	provider, err := loadAuthProvider()
	if err != nil {
		return err
	}

	// One buffered reader for both questions below, so the first doesn't
	// swallow the second's answer when input is piped.
	cmd.SetIn(bufio.NewReader(cmd.InOrStdin()))

	if provider.LoggedIn() {
		if user, err := provider.CurrentUser(cmd.Context()); err == nil {
			_, _ = fmt.Fprintf(cmd.OutOrStdout(), "Already logged in as %s (%s).\n", user.UserName, user.Email)
		} else {
			_, _ = fmt.Fprintln(cmd.OutOrStdout(), "Already logged in.")
		}
		if !confirm(cmd, "Log in again and replace the current session?") {
			_, _ = fmt.Fprintln(cmd.OutOrStdout(), "Cancelled.")
			return ensureConsent(cmd, provider)
		}
	}

	login := provider.Login
	if device, _ := cmd.Flags().GetBool("device"); device {
		login = func(ctx context.Context) error {
			return provider.LoginDevice(ctx, func(url, code string) {
				_, _ = fmt.Fprintf(cmd.OutOrStdout(),
					"On any device, open %s\nand enter this code: %s\n\nWaiting for approval… (Ctrl-C to cancel)\n", url, code)
			})
		}
	}
	if err := login(cmd.Context()); err != nil {
		return fmt.Errorf("login failed: %w", err)
	}

	if user, err := provider.CurrentUser(cmd.Context()); err == nil {
		_, _ = fmt.Fprintf(cmd.OutOrStdout(), "Logged in as %s (%s).\n", user.UserName, user.Email)
	} else {
		_, _ = fmt.Fprintln(cmd.OutOrStdout(), "Logged in.")
	}
	return ensureConsent(cmd, provider)
}

// ensureConsent shows the data notice (CO-309) unless the current version
// is already accepted.
func ensureConsent(cmd *cobra.Command, provider *auth.Provider) error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	token, err := provider.AccessToken(cmd.Context())
	if err != nil {
		return fmt.Errorf("checking the data policy: %w", err)
	}
	dir, err := config.Dir()
	if err != nil {
		return err
	}
	return promptConsent(cmd, api.NewClient(cfg.APIURL, cfg.AnonKey), token, filepath.Join(dir, consent.MarkerFile))
}

func promptConsent(cmd *cobra.Command, client *api.Client, token, markerPath string) error {
	current, err := client.GetConsent(cmd.Context(), token)
	if err != nil {
		return fmt.Errorf("checking the data policy: %w", err)
	}
	if !current.Accepted {
		out := cmd.OutOrStdout()
		_, _ = fmt.Fprintf(out, "\n%s\n\nPolicy version %d. Type yes to accept: ", current.Notice, current.PolicyVersion)
		line, _ := bufio.NewReader(cmd.InOrStdin()).ReadString('\n')
		if strings.TrimSpace(line) != "yes" {
			return errors.New("data policy not accepted — nothing will be uploaded until you run `carryon login` again and type yes")
		}
		if err := client.RecordConsent(cmd.Context(), token, current.PolicyVersion); err != nil {
			return fmt.Errorf("recording your acceptance: %w", err)
		}
		_, _ = fmt.Fprintln(out, "Accepted.")
	}
	_ = os.Remove(markerPath) // stale "uploads are held" line in `carryon status`
	return nil
}

func runLogout(cmd *cobra.Command, args []string) error {
	provider, err := loadAuthProvider()
	if err != nil {
		if errors.Is(err, config.ErrNotConfigured) {
			_, _ = fmt.Fprintln(cmd.OutOrStdout(), "Not logged in.")
			return nil
		}
		return err
	}

	if !provider.LoggedIn() {
		_, _ = fmt.Fprintln(cmd.OutOrStdout(), "Not logged in.")
		return nil
	}

	if err := provider.Logout(); err != nil {
		return fmt.Errorf("logout failed: %w", err)
	}
	_, _ = fmt.Fprintln(cmd.OutOrStdout(), "Logged out.")
	return nil
}

// confirm asks a yes/no question on the command's own in/out streams (so
// it's swappable in tests), defaulting to no on anything but an explicit
// y/yes.
func confirm(cmd *cobra.Command, prompt string) bool {
	_, _ = fmt.Fprintf(cmd.OutOrStdout(), "%s [y/N] ", prompt)
	line, _ := bufio.NewReader(cmd.InOrStdin()).ReadString('\n')
	line = strings.TrimSpace(strings.ToLower(line))
	return line == "y" || line == "yes"
}
