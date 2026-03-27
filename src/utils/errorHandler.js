import Toast from 'react-native-toast-message';

export const showError = (error, fallbackMessage) => {
    const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        fallbackMessage ||
        "Something went wrong. Please try again.";

    Toast.show({
        type: "error",
        text1: "Error",
        text2: message,
        position: "top",
        visibilityTime: 4000,
    });
};

export const showSuccess = (message) => {
    Toast.show({
        type: "success",
        text1: "Success",
        text2: message,
        position: "top",
        visibilityTime: 3000,
    });
};

export const showInfo = (message) => {
    Toast.show({
        type: "info",
        text1: "Info",
        text2: message,
        position: "top",
        visibilityTime: 3000,
    });
};
