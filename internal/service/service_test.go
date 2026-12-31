package service

import (
	"errors"
	"slices"
	"testing"

	kservice "github.com/kardianos/service"
)

type fakeController struct {
	installed, running bool
	restartErr         error
	calls              []string
}

func (f *fakeController) Status() (kservice.Status, error) {
	switch {
	case !f.installed:
		return kservice.StatusUnknown, kservice.ErrNotInstalled
	case f.running:
		return kservice.StatusRunning, nil
	}
	return kservice.StatusStopped, nil
}

func (f *fakeController) Install() error {
	f.calls, f.installed = append(f.calls, "install"), true
	return nil
}

func (f *fakeController) Start() error {
	f.calls = append(f.calls, "start")
	return nil
}

func (f *fakeController) Restart() error {
	f.calls = append(f.calls, "restart")
	return f.restartErr
}

func TestInstallAndStart(t *testing.T) {
	for name, tc := range map[string]struct {
		fake *fakeController
		want []string
	}{
		"not installed": {&fakeController{}, []string{"install", "start"}},
		"stopped":       {&fakeController{installed: true}, []string{"start"}},
		"running":       {&fakeController{installed: true, running: true}, []string{"restart"}},
	} {
		t.Run(name, func(t *testing.T) {
			if err := installAndStart(tc.fake); err != nil {
				t.Fatalf("installAndStart: %v", err)
			}
			if !slices.Equal(tc.fake.calls, tc.want) {
				t.Errorf("calls = %v, want %v", tc.fake.calls, tc.want)
			}
		})
	}
}

func TestInstallAndStartReportsRestartFailure(t *testing.T) {
	want := errors.New("access denied")
	err := installAndStart(&fakeController{installed: true, running: true, restartErr: want})
	if !errors.Is(err, want) {
		t.Errorf("err = %v, want it to wrap %v", err, want)
	}
}
