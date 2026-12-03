import { LoginScreen } from '@/features/auth/login-screen';

/** Login email (App Design 2 2008:3065): the default login, email first. */
export default function SignInEmailScreen() {
  return <LoginScreen mode="email" />;
}
