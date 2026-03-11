import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

const useAuthStore = create((set) => ({
  user: null,
  token: null,
  isLoading: true, // For initial token check
  error: null,

  // Load token from secure store on app start
  checkAuth: async () => {
    try {
      set({ isLoading: true });
      const storedToken = await SecureStore.getItemAsync('macro_user_token');
      if (storedToken) {
        set({ token: storedToken, isLoading: false });
      } else {
        set({ token: null, user: null, isLoading: false });
      }
    } catch (error) {
      console.error('Error reading token', error);
      set({ isLoading: false });
    }
  },

  // Save token and user data
  login: async (token, userData) => {
    try {
      await SecureStore.setItemAsync('macro_user_token', token);
      set({ token, user: userData, error: null });
    } catch (error) {
      console.error('Error saving token', error);
      set({ error: 'Failed to save login data' });
    }
  },

  // Remove token
  logout: async () => {
    try {
      await SecureStore.deleteItemAsync('macro_user_token');
      set({ token: null, user: null });
    } catch (error) {
      console.error('Error removing token', error);
    }
  },

  setError: (error) => set({ error })
}));

export default useAuthStore;
