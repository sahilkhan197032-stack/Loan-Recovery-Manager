import AsyncStorage from "@react-native-async-storage/async-storage";

const TOKEN_KEY = "ayij_auth_token";
let _cachedToken: string | null = null;

export const getToken = (): string | null => _cachedToken;

export const loadToken = async (): Promise<string | null> => {
  _cachedToken = await AsyncStorage.getItem(TOKEN_KEY);
  return _cachedToken;
};

export const saveToken = async (token: string): Promise<void> => {
  _cachedToken = token;
  await AsyncStorage.setItem(TOKEN_KEY, token);
};

export const clearToken = async (): Promise<void> => {
  _cachedToken = null;
  await AsyncStorage.removeItem(TOKEN_KEY);
};
