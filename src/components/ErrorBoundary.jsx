import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error("UI boundary caught error:", error);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "2rem",
            textAlign: "center",
            backgroundColor: "#fff9fc",
            color: "#15070c",
            fontFamily: "Georgia, serif",
          }}
        >
          <h1 style={{ fontSize: "2rem", marginBottom: "0.75rem" }}>
            Something went wrong
          </h1>
          <p style={{ maxWidth: "420px", color: "#7a5869", marginBottom: "1.5rem" }}>
            Please refresh the page to continue browsing.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: "0.75rem 1.75rem",
              backgroundColor: "#64384f",
              color: "#ffffff",
              border: "none",
              borderRadius: "999px",
              cursor: "pointer",
              fontSize: "0.75rem",
              letterSpacing: "1.5px",
              textTransform: "uppercase",
            }}
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
