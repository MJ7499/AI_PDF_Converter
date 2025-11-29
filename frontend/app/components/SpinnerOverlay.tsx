"use client";
import React from "react";

export default function SpinnerOverlay({ show, message = "Processing your PDF..." }: { show: boolean; message?: string }) {
  if (!show) return null;
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex flex-col justify-center items-center">
      <div className="animate-spin rounded-full h-20 w-20 border-4 border-white border-t-transparent" />
      <p className="text-white mt-4 font-semibold">{message}</p>
    </div>
  );
}
