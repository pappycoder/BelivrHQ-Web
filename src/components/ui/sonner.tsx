"use client"

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme = "light" } = useTheme()

  return (
    <Sonner
      theme={resolvedTheme as ToasterProps["theme"]}
      position="top-right"
      closeButton
      duration={3000}
      gap={12}
      offset={24}
      mobileOffset={16}
      toastOptions={{ className: "app-toast" }}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-5" />,
        info: <InfoIcon className="size-5" />,
        warning: <TriangleAlertIcon className="size-5" />,
        error: <OctagonXIcon className="size-5" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          // Keep the application viewport anchored even if modal/page CSS
          // overrides Sonner's injected positioning stylesheet.
          "--width": "440px",
          position: "fixed",
          pointerEvents: "auto",
          top: "var(--app-toast-top, 24px)",
          right: "var(--app-toast-right, 24px)",
          left: "var(--app-toast-left, auto)",
          bottom: "auto",
          zIndex: 999999999,
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "1rem",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
