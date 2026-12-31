package config

import (
	"errors"
	"os"
	"path/filepath"
	"runtime"
	"testing"
)

// withFakeHome points os.UserHomeDir() (and so Dir()/path()) at a temp
// directory for the duration of the test, on both Unix (HOME) and Windows
// (USERPROFILE).
func withFakeHome(t *testing.T) string {
	t.Helper()
	dir := t.TempDir()
	t.Setenv("HOME", dir)
	t.Setenv("USERPROFILE", dir)
	return dir
}

func TestLoadReturnsErrNotConfiguredWhenMissing(t *testing.T) {
	withFakeHome(t)
	_, err := Load()
	if !errors.Is(err, ErrNotConfigured) {
		t.Fatalf("Load() error = %v, want ErrNotConfigured", err)
	}
}

func TestSaveThenLoadRoundTrips(t *testing.T) {
	withFakeHome(t)

	want := &Config{APIURL: "http://127.0.0.1:54421", AnonKey: "sb_publishable_test"}
	if err := Save(want); err != nil {
		t.Fatalf("Save() error = %v", err)
	}

	got, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if got.APIURL != want.APIURL || got.AnonKey != want.AnonKey {
		t.Errorf("Load() = %+v, want %+v", got, want)
	}
}

func TestSaveThenLoadRoundTripsRepos(t *testing.T) {
	withFakeHome(t)

	want := &Config{
		APIURL:  "http://127.0.0.1:54421",
		AnonKey: "sb_publishable_test",
		Repos: map[string]string{
			"github.com/devminified/acme-api": "/Users/ali/code/acme-api",
		},
	}
	if err := Save(want); err != nil {
		t.Fatalf("Save() error = %v", err)
	}

	got, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if got.Repos["github.com/devminified/acme-api"] != "/Users/ali/code/acme-api" {
		t.Errorf("Load().Repos = %+v, want the saved mapping", got.Repos)
	}
}

func TestLoadRejectsMissingFields(t *testing.T) {
	withFakeHome(t)

	if err := Save(&Config{AnonKey: "key-only"}); err != nil {
		t.Fatalf("Save() error = %v", err)
	}
	if _, err := Load(); err == nil {
		t.Error("Load() with empty api_url = nil error, want an error")
	}
}

func TestLoadGeneratesAndPersistsAMachineIDWhenMissing(t *testing.T) {
	withFakeHome(t)
	if err := Save(&Config{APIURL: "http://127.0.0.1:54421", AnonKey: "sb_publishable_test"}); err != nil {
		t.Fatalf("Save() error = %v", err)
	}

	got, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if got.MachineID == "" {
		t.Fatal("Load() left MachineID empty")
	}

	// Persisted, not just set in memory — a second Load() (simulating
	// the next `carryon agent` run) must see the exact same ID.
	again, err := Load()
	if err != nil {
		t.Fatalf("second Load() error = %v", err)
	}
	if again.MachineID != got.MachineID {
		t.Errorf("second Load().MachineID = %q, want %q (stable across restarts)", again.MachineID, got.MachineID)
	}
}

func TestLoadNeverRegeneratesAnExistingMachineID(t *testing.T) {
	withFakeHome(t)
	if err := Save(&Config{APIURL: "http://127.0.0.1:54421", AnonKey: "sb_publishable_test", MachineID: "existing-id"}); err != nil {
		t.Fatalf("Save() error = %v", err)
	}

	got, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if got.MachineID != "existing-id" {
		t.Errorf("Load().MachineID = %q, want the already-saved %q", got.MachineID, "existing-id")
	}
}

func TestSaveWritesPrivateFile(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("POSIX permission bits don't apply on Windows")
	}
	dir := withFakeHome(t)

	if err := Save(&Config{APIURL: "http://x", AnonKey: "y"}); err != nil {
		t.Fatalf("Save() error = %v", err)
	}

	info, err := os.Stat(filepath.Join(dir, ".carryon", "config.toml"))
	if err != nil {
		t.Fatalf("stat config.toml: %v", err)
	}
	if perm := info.Mode().Perm(); perm != 0o600 {
		t.Errorf("config.toml mode = %o, want 0600", perm)
	}
}

func setDefaults(t *testing.T, url, key string) {
	t.Helper()
	oldURL, oldKey := DefaultAPIURL, DefaultAnonKey
	DefaultAPIURL, DefaultAnonKey = url, key
	t.Cleanup(func() { DefaultAPIURL, DefaultAnonKey = oldURL, oldKey })
}

func TestLoadUsesBuildDefaultsWithoutPinningThem(t *testing.T) {
	t.Setenv("HOME", t.TempDir())
	t.Setenv("USERPROFILE", os.Getenv("HOME"))
	setDefaults(t, "https://one.example.com", "key-one")

	first, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if first.APIURL != "https://one.example.com" || first.AnonKey != "key-one" || first.MachineID == "" {
		t.Fatalf("unexpected config: %+v", first)
	}
	// What `carryon pull` does: save a loaded config.
	if err := Save(first); err != nil {
		t.Fatalf("Save: %v", err)
	}

	setDefaults(t, "https://two.example.com", "key-two")
	second, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if second.APIURL != "https://two.example.com" || second.AnonKey != "key-two" {
		t.Errorf("a later release's defaults were not used: %+v", second)
	}
	if second.MachineID != first.MachineID {
		t.Errorf("machine id changed: %q -> %q", first.MachineID, second.MachineID)
	}
}

func TestLoadPrefersFileAndNeverMixesBackends(t *testing.T) {
	t.Setenv("HOME", t.TempDir())
	t.Setenv("USERPROFILE", os.Getenv("HOME"))
	setDefaults(t, "https://default.example.com", "default-key")

	if err := Save(&Config{APIURL: "http://own.example.com"}); err != nil {
		t.Fatalf("Save: %v", err)
	}
	if cfg, err := Load(); err == nil {
		t.Fatalf("api_url alone must not borrow the default anon key, got %+v", cfg)
	}

	if err := Save(&Config{APIURL: "http://own.example.com", AnonKey: "own-key"}); err != nil {
		t.Fatalf("Save: %v", err)
	}
	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if cfg.APIURL != "http://own.example.com" || cfg.AnonKey != "own-key" {
		t.Errorf("file values were not used: %+v", cfg)
	}
}
