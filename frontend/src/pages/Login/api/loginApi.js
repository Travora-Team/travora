import { authApi } from '../../../shared/api/authApi';

export const loginApi = {
  initiateLoginOtp: (payload) => authApi.initiateLoginOtp(payload),
  loginDirect: (payload) => authApi.loginDirect(payload),
  forgotPassword: (payload) => authApi.forgotPassword(payload),
  resetPassword: (payload) => authApi.resetPassword(payload),
};
