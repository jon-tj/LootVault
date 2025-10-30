// src/services/realtime.js
import * as signalR from "@microsoft/signalr";

export function createHubConnection(hubUrl, getToken) {
  const connection = new signalR.HubConnectionBuilder()
    .withUrl(hubUrl, {
      accessTokenFactory: () => (getToken ? getToken() || "" : ""),
      // transport: signalR.HttpTransportType.WebSockets,
      withCredentials: true,
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 20000])
    .build();

  connection.onreconnecting(() => console.log("SignalR reconnecting..."));
  connection.onreconnected(() => console.log("SignalR reconnected."));
  connection.onclose((e) => console.log("SignalR closed:", e?.message));

  return connection;
}
