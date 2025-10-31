import * as signalR from "@microsoft/signalr";

const hubs = new Map();

export const typesOfLevels = {
	TRACE: signalR.LogLevel.Trace,
	DEBUG: signalR.LogLevel.Debug,
	INFORMATION: signalR.LogLevel.Information,
	WARNING: signalR.LogLevel.Warning,
	ERROR: signalR.LogLevel.Error,
};

export const CONSOLE_LEVEL = typesOfLevels.ERROR;

export function attachHub(url, tokenFactory) {
	let entry = hubs.get(url);
	if (!entry) {
		const connection = new signalR.HubConnectionBuilder()
			.withUrl(url, {
				accessTokenFactory: tokenFactory ? async () => (await tokenFactory()) || "" : undefined,
				transport: signalR.HttpTransportType.WebSockets,
				skipNegotiation: false,
			})
			.withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
			.configureLogging(CONSOLE_LEVEL)
			.build();

		connection.serverTimeoutInMilliseconds = 30000;
		connection.keepAliveIntervalInMilliseconds = 15000;

		let startPromise = null;
		async function ensureStarted() {
			if (connection.state === signalR.HubConnectionState.Connected) return;
			if (startPromise) return startPromise;
			startPromise = connection.start().catch((e) => {
				startPromise = null;
				throw e;
			});
			return startPromise;
		}

		entry = { connection, refCount: 0, startPromise: ensureStarted };
		connection.ensureStarted = ensureStarted;

		connection.onclose((err) => {
			if (CONSOLE_LEVEL !== typesOfLevels.ERROR) console.warn("[signalR] connection closed", err);
		});

		hubs.set(url, entry);
	}

	entry.refCount += 1;

	const detach = async () => {
		if (!hubs.has(url)) return;
		const e = hubs.get(url);
		if (!e) return;
		e.refCount -= 1;
		if (e.refCount <= 0) {
			hubs.delete(url);
			try {
				await Promise.resolve(e.connection.ensureStarted?.()).catch(() => {});
			} finally {
				try {
					await e.connection.stop();
				} catch {}
			}
		}
	};

	return { connection: entry.connection, detach };
}

export function createHubConnection(url, tokenFactory) {
	const { connection } = attachHub(url, tokenFactory);
	return connection;
}
