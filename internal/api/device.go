package api

import "context"

// DeviceLogin is start-device-login's (issue #62) response. DeviceSecret is
// how this machine proves it started the login; it is never shown.
type DeviceLogin struct {
	UserCode        string `json:"userCode"`
	DeviceSecret    string `json:"deviceSecret"`
	VerificationURL string `json:"verificationUrl"`
	ExpiresIn       int    `json:"expiresIn"`
	Interval        int    `json:"interval"`
}

// Poll statuses.
const (
	DevicePending  = "pending"
	DeviceApproved = "approved"
	DeviceExpired  = "expired"
)

// DevicePoll is poll-device-login's response; AuthCode is set once approved.
type DevicePoll struct {
	Status   string `json:"status"`
	AuthCode string `json:"authCode"`
}

// StartDeviceLogin registers a pending login. It needs no session, so the
// anon key stands in for the access token.
func (c *Client) StartDeviceLogin(ctx context.Context, codeChallenge, hostname string) (*DeviceLogin, error) {
	var out DeviceLogin
	body := map[string]any{"codeChallenge": codeChallenge, "hostname": hostname}
	if err := c.post(ctx, "start-device-login", c.apiKey, body, &out); err != nil {
		return nil, err
	}
	return &out, nil
}

// PollDeviceLogin asks whether the pending login was approved yet.
func (c *Client) PollDeviceLogin(ctx context.Context, deviceSecret string) (*DevicePoll, error) {
	var out DevicePoll
	body := map[string]any{"deviceSecret": deviceSecret}
	if err := c.post(ctx, "poll-device-login", c.apiKey, body, &out); err != nil {
		return nil, err
	}
	return &out, nil
}
