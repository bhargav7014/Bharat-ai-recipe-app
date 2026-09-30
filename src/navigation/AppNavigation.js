import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import SplashScreen from "../screens/SplashScreen";
import AuthLoading from "../screens/AuthLoading";
import Login from "../screens/Login";
import Register from "../screens/Register";

import TabsNavigator from "./TabsNavigator";
import RecipeDetails from "../components/RecipeDetails";

const Stack = createNativeStackNavigator();

export default function AppNavigation() {
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen
        name="Splash"
        component={SplashScreen}
        options={{ animation: "fade" }}
      />

      <Stack.Screen
        name="AuthLoading"
        component={AuthLoading}
        options={{ animation: "fade" }}
      />

      <Stack.Screen name="Login" component={Login} />
      <Stack.Screen name="Register" component={Register} />

      <Stack.Screen name="Main" component={TabsNavigator} />
      <Stack.Screen
        name="RecipeDetails"
        component={RecipeDetails}
        options={{ animation: "slide_from_bottom" }}
      />
    </Stack.Navigator>
  );
}
