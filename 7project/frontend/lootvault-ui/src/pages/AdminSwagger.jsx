import { useContext } from "react";
import { AuthContext } from "../js/AuthContext";
import SwaggerUI from "swagger-ui-react";
import "swagger-ui-react/swagger-ui.css";

export default function AdminSwagger() {
  const { token } = useContext(AuthContext);

  return (
    <SwaggerUI
      url="/swagger/v1/swagger.json"
      requestInterceptor={(req) => {
        if (token) req.headers["Authorization"] = `Bearer ${token}`;
        return req;
      }}
      persistAuthorization
      docExpansion="none"
      defaultModelsExpandDepth={-1}
      filter={true}
      displayRequestDuration={true}
    />
  );
}
