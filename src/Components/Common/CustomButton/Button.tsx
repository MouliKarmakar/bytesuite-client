"use client";

import React from "react";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "icon" | "tab" | "lang";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  active?: boolean;
}

const ACTIVE_CLASS: Partial<Record<ButtonVariant, string>> = {
  tab: styles.tabActive,
  lang: styles.langActive,
};

/** Reusable button supporting the playground's visual variants. */
export default function Button({
  variant = "primary",
  active = false,
  type = "button",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  const activeClass = active ? ACTIVE_CLASS[variant] ?? "" : "";
  const classes = [styles[variant], activeClass, className]
    .filter(Boolean)
    .join(" ");

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}