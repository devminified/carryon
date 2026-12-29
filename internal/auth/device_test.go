package auth

import (
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

// deviceServer plays the two device-login functions and the token endpoint;
// polls answers each poll in turn.
func deviceServer(t *testing.T, polls []func(http.ResponseWriter)) (*Provider, *map[string]string) {
	t.Helper()
	exchanged := map[string]string{}
	var challenge string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var body map[string]string
		_ = json.NewDecoder(r.Body).Decode(&body)
		switch r.URL.Path {
		case "/functions/v1/start-device-login":
			challenge = body["codeChallenge"]
			_, _ = w.Write([]byte(`{"userCode":"BCDF-GHJK","deviceSecret":"secret","verificationUrl":"http://web/device","expiresIn":600,"interval":5}`))
		case "/functions/v1/poll-device-login":
			if len(polls) == 0 {
				t.Error("polled more often than expected")
				w.WriteHeader(http.StatusBadRequest)
				return
			}
			next := polls[0]
			polls = polls[1:]
			next(w)
		case "/auth/v1/token":
			exchanged = body
			exchanged["challenge"] = challenge
			_, _ = w.Write([]byte(`{"access_token":"access","refresh_token":"refresh","expires_in":3600}`))
		}
	}))
	t.Cleanup(srv.Close)

	wait := pollWait
	pollWait = func(context.Context, time.Duration) error { return nil }
	t.Cleanup(func() { pollWait = wait })

	s := &store{primary: &fakeBackend{}, fallback: &fakeBackend{}}
	return &Provider{client: newAuthClient(srv.URL, "anon"), store: s}, &exchanged
}

func reply(status int, body string) func(http.ResponseWriter) {
	return func(w http.ResponseWriter) {
		w.WriteHeader(status)
		_, _ = w.Write([]byte(body))
	}
}

func TestLoginDevice(t *testing.T) {
	p, exchanged := deviceServer(t, []func(http.ResponseWriter){
		reply(200, `{"status":"pending"}`),
		reply(502, `bad gateway`), // retried
		reply(200, `{"status":"approved","authCode":"the-code"}`),
	})

	var shownURL, shownCode string
	err := p.LoginDevice(context.Background(), func(u, c string) { shownURL, shownCode = u, c })
	if err != nil {
		t.Fatalf("LoginDevice() error = %v", err)
	}
	if shownURL != "http://web/device" || shownCode != "BCDF-GHJK" {
		t.Errorf("show got %q %q", shownURL, shownCode)
	}
	got := *exchanged
	if got["auth_code"] != "the-code" {
		t.Errorf("auth_code = %q", got["auth_code"])
	}
	sum := sha256.Sum256([]byte(got["code_verifier"]))
	if base64.RawURLEncoding.EncodeToString(sum[:]) != got["challenge"] {
		t.Error("the verifier sent to the token endpoint doesn't match the challenge sent at the start")
	}
	if stored, err := p.store.get(); err != nil || stored != "refresh" {
		t.Errorf("stored refresh token = %q, %v", stored, err)
	}
}

func TestLoginDeviceExpired(t *testing.T) {
	p, _ := deviceServer(t, []func(http.ResponseWriter){reply(200, `{"status":"expired"}`)})
	err := p.LoginDevice(context.Background(), func(string, string) {})
	if !errors.Is(err, ErrDeviceExpired) {
		t.Fatalf("error = %v, want ErrDeviceExpired", err)
	}
	if p.LoggedIn() {
		t.Error("logged in after an expired code")
	}
}

func TestLoginDeviceStopsOnARefusal(t *testing.T) {
	p, _ := deviceServer(t, []func(http.ResponseWriter){reply(400, `{"error":"validation_failed"}`)})
	if err := p.LoginDevice(context.Background(), func(string, string) {}); err == nil {
		t.Fatal("error = nil, want the 400 to end the login")
	}
}
