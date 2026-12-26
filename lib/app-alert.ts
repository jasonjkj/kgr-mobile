import { Alert, type AlertButton, Platform } from "react-native";

type ConfirmOptions = {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
};

const isWeb = Platform.OS === "web";

export const appAlert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    if (isWeb) {
      const content = message ? `${title}\n\n${message}` : title;
      window.alert(content);

      if (buttons?.length === 1) {
        buttons[0]?.onPress?.();
      }
      return;
    }

    Alert.alert(title, message, buttons);
  },

  confirm({
    title,
    message,
    confirmText = "确认",
    cancelText = "取消",
    destructive = false,
    onConfirm,
    onCancel,
  }: ConfirmOptions) {
    if (isWeb) {
      const confirmed = window.confirm(`${title}\n\n${message}`);
      if (confirmed) {
        onConfirm?.();
      } else {
        onCancel?.();
      }
      return;
    }

    Alert.alert(title, message, [
      { text: cancelText, style: "cancel", onPress: onCancel },
      {
        text: confirmText,
        style: destructive ? "destructive" : "default",
        onPress: onConfirm,
      },
    ]);
  },
};
