import type { FormEvent } from "react";

type Props = {
  mode: "signin" | "signup";
  email: string;
  password: string;
  busy: boolean;
  error: string;
  notice: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onModeChange: () => void;
  onSubmit: (event: FormEvent) => void;
};

export function AuthScreen(props: Props) {
  const { mode, email, password, busy, error, notice, onEmailChange, onPasswordChange, onModeChange, onSubmit } = props;
  return <main className="auth-screen">
    <form className="auth-card" onSubmit={onSubmit}>
      <div className="auth-wordmark">atlas</div>
      <h1>{mode === "signin" ? "Sign in" : "Create account"}</h1>
      <label className="field"><span>Email</span><input type="email" autoComplete="email" value={email} onChange={e => onEmailChange(e.target.value)} required /></label>
      <label className="field"><span>Password</span><input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={mode === "signup" ? 8 : undefined} value={password} onChange={e => onPasswordChange(e.target.value)} required /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-notice" role="status">{notice}</p>}
      <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
      <button className="text-button auth-toggle" type="button" onClick={onModeChange}>{mode === "signin" ? "Create account" : "Back to sign in"}</button>
    </form>
  </main>;
}
