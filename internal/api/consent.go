package api

import "context"

// Consent is get-consent's (CO-309) response: the current data notice and
// whether the caller has accepted it.
type Consent struct {
	PolicyVersion int    `json:"policyVersion"`
	Notice        string `json:"notice"`
	Accepted      bool   `json:"accepted"`
}

// CodeConsentRequired is the error code every upload function returns to a
// caller with no current consent.
const CodeConsentRequired = "consent_required"

// GetConsent calls the get-consent Edge Function.
func (c *Client) GetConsent(ctx context.Context, accessToken string) (*Consent, error) {
	var out Consent
	if err := c.post(ctx, "get-consent", accessToken, map[string]any{}, &out); err != nil {
		return nil, err
	}
	return &out, nil
}

// RecordConsent calls the record-consent Edge Function. policyVersion is
// the version whose text the developer was just shown.
func (c *Client) RecordConsent(ctx context.Context, accessToken string, policyVersion int) error {
	return c.post(ctx, "record-consent", accessToken, map[string]any{"policyVersion": policyVersion}, nil)
}
