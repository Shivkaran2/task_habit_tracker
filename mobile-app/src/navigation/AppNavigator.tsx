import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import VerifyNoticeScreen from '../screens/VerifyNoticeScreen';
import DashboardScreen from '../screens/DashboardScreen';
import { useAuthContext } from '../hooks/AuthContext';

export type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  VerifyNotice: undefined;
  Dashboard: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = (): React.JSX.Element => {
  const theme = DefaultTheme;
  const { auth, isInitialized } = useAuthContext();

  if (!isInitialized) {
    return <NavigationContainer theme={theme} />;
  }

  return (
    <NavigationContainer theme={theme}>
      {!auth.token ? (
        <Stack.Navigator screenOptions={{ headerShown: true }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
          <Stack.Screen name="VerifyNotice" component={VerifyNoticeScreen} />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: true }}>
          <Stack.Screen name="Dashboard" component={DashboardScreen} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
};

export default AppNavigator;
