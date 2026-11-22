/* Global test setup: in-memory AsyncStorage (official mock shipped with the package). */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
