import { Link } from "react-router-dom";

function getErrorInfo(statusCode) {
  if (!statusCode) {
    return {
      friendlyCode: "Error",
      title: "Something went wrong",
      message: "An unexpected error occurred.",
    };
  }

  switch (statusCode) {
    case 400:
      return {
        friendlyCode: "400",
        title: "Bad request",
        message: "The request could not be understood. Please try again.",
      };
    case 401:
      return {
        friendlyCode: "401",
        title: "Not authorized",
        message: "You need to sign in to access this resource.",
      };
    case 403:
      return {
        friendlyCode: "403",
        title: "Forbidden",
        message: "You don’t have permission to access this resource.",
      };
    case 404:
      return {
        friendlyCode: "404",
        title: "Page not found",
        message: "The page you’re looking for doesn’t exist or has moved.",
      };
    case 408:
      return {
        friendlyCode: "408",
        title: "Request timeout",
        message: "The server took too long to respond. Please try again.",
      };
    case 429:
      return {
        friendlyCode: "429",
        title: "Too many requests",
        message: "You’ve hit a rate limit. Please try again shortly.",
      };
    case 500:
      return {
        friendlyCode: "500",
        title: "Server error",
        message: "The server encountered an error. Please try again later.",
      };
    case 502:
    case 503:
    case 504:
      return {
        friendlyCode: String(statusCode),
        title: "Service unavailable",
        message: "The service is temporarily unavailable. Please try again soon.",
      };
    default:
      if (statusCode >= 400 && statusCode < 500) {
        return {
          friendlyCode: String(statusCode),
          title: "Request error",
          message: "There was a problem with the request that was sent.",
        };
      }

      if (statusCode >= 500 && statusCode < 600) {
        return {
          friendlyCode: String(statusCode),
          title: "Server error",
          message: "The server failed to handle the request.",
        };
      }

      return {
        friendlyCode: String(statusCode),
        title: "Unexpected error",
        message: "An unexpected error occurred.",
      };
  }
}

export default function ErrorPage(props) {
  const { statusCode, title, message } = props;
  const info = getErrorInfo(statusCode);

  return (
    <div className="error-page">
      <div className="error-code">{info.friendlyCode}</div>
      <h1>{title || info.title}</h1>
      <p>{message || info.message}</p>

      <Link to="/" className="error-link">
        ← Back to home
      </Link>
    </div>
  );
}
