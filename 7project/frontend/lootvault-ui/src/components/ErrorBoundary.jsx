import React from "react";
import ErrorPage from "./ErrorPage";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("React error boundary caught:", error, info);
    // Optional: send to logging/monitoring here
  }

  render() {
    if (this.state.hasError) {
      const err = this.state.error || {};
      // If some error you throw has err.status / err.statusCode we’ll respect it,
      // otherwise treat it as a 500.
      const statusCode = err.status || err.statusCode || 500;
      return <ErrorPage statusCode={statusCode} />;
    }

    return this.props.children;
  }
}
