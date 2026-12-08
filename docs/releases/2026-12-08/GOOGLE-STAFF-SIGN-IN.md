# Google sign-in for existing staff

Vercel feedback `er58kFdij03i` adds an optional Google sign-in button using the existing Supabase PKCE client. The callback returns to the same deployment. The browser exchanges the code and verifies the resulting Auth user through the existing governed staff context before showing the dashboard. Staff creation, invitations, roles and centre assignments use the existing administrative flow.

## Preview activation and acceptance

Obtain owner approval to configure the Google provider on Preview Supabase `nilzfsahxoxibvrwsqkd`, retain disabled public signups, and allow only the approved Preview deployment callback. Set `MASS_GOOGLE_SIGN_IN=1` for the dedicated Vercel Preview branch after the provider is ready. Keep provider credentials in the approved secret store. The build exposes the button only on Preview builds configured for Preview Supabase.

Verify that a pre-approved test staff member using the same verified Google email retains the existing Auth identity, application role and centre scope. Exercise an unapproved Google identity, provider cancellation, password sign-in and the existing invitation and password setup flow. Remove the branch setting and redeploy to hide the Google option if verification fails.
