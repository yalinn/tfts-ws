const { createServer } = require('http');
const server = createServer();
const { Server } = require('socket.io');
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});
server.listen(8081, "0.0.0.0");
server.on('listening', () => {
    console.log('listening on port 8081');
});

const sockets = new Map();
const routes = new Map();

const myNamespace = io.of("/my-namespace");
const ogiSocket = io.of("/locations");

function fetchUser(token) {
    return fetch("https://tfts.yalin.app/session", {
        headers: {
            Authorization: "Bearer " + token,
        },
    }).then((res) => {
        if (res.ok) {
            return res.json();
        }
        throw new Error("Unauthorized");
    }).then((user) => {
        return user;
    }).catch((error) => {
        return null;
    });
}

const mainsocket = io.of("/");
mainsocket.on("connection", async (client) => {
    const token = client.handshake.auth["token"];
    if (!token) {
        console.log("The client is unauthorized: " + client.id);
        return client.disconnect();
    }
    const user = await fetchUser(token);
    if (!user) {
        console.log("The client is unauthorized: " + client.id);
        return client.disconnect();
    }
    console.log("The client has connected: " + user.username);
    client.join(user.userType);
    client.on("disconnect", () => {
        console.log("The client has disconnected: " + client.id);
    });
    client.on("join", ({ room }) => {
        if (!room || typeof room !== "string") return;
        if (client.rooms.has(room)) return;
        client.join(room);
    });
    client.on("leave", ({ room }) => {
        if (!room || typeof room !== "string") return;
        if (!client.rooms.has(room)) return;
        client.leave(room);
    });
    client.on("start_route", ({ routeId, location }) => {
        console.log(`${user.username} started the route ${routeId}`);
        if (user.userType !== "driver") return;
        if (!routeId || typeof routeId !== "string") return;
        mainsocket.broadcast.to(routeId).emit("bus_location", { location, driver: user.id });
    });
    client.on("location", ({ routeId, location }) => {
        console.log({ routeId, location })
        console.log(`${user.username} is at ${location.lat}, ${location.lng}`);
        if (user.userType !== "driver") return;
        if (!routeId || typeof routeId !== "string") return;
        mainsocket.to(routeId).emit("bus_location", { location, driver: user.id });
    });
    client.on("join_route", ({ routeId }) => {
        console.log(`${user.username} joined the route ${routeId}`);
        if (user.userType !== "passenger") return;
        if (!routeId || typeof routeId !== "string") return;
        client.join(routeId);
        /* const driver = mainsocket.in("driver").connected[user.id];
        if (driver) {
            driver.emit("join_route", { passenger: user.id, routeId });
        } */
    });
    client.on("leave_route", ({ routeId }) => {
        console.log(`${user.username} left the route ${routeId}`);
        if (user.userType !== "passenger") return;
        if (!routeId || typeof routeId !== "string") return;
        client.leave(routeId);
        /* const driver = mainsocket.in("driver").connected[user.id];
        if (driver) {
            driver.emit("leave_route", { passenger: user.id, routeId });
        } */
    });
});

const ogiSockets = new Map();

ogiSocket.on("connection", (client) => {
    console.log("connected to ogiSocket"); // x8WIv7-mJelg7on_ALbx
    ogiSockets.set(client.id, client);
    ogiSocket.emit("hello", { id: client.id });
    client.on("hello", (data) => {
        if (!data || !data.type) return;
        client.type = data.type;
        ogiSockets.set(client.id, client);
    });
    client.on("disconnect", () => {
        if (ogiSockets.has(client.id)) {
            ogiSockets.delete(client.id);
        }
    });
    client.on("whereUat", (data) => {
        ogiSockets.forEach((socket) => {
            if (socket.type === "driver") socket.emit("whereUat", { ...data, clientId: client.id });
        });
    });
    client.on("hereIam", (data) => {
        ogiSockets.get(data?.clientId)?.emit("hereIam", { ...data, date: new Date().getTime() });
    });
});

myNamespace.on("connection", (socket) => {
    console.log("connected to my-namespace");
});

myNamespace.on('connection', function (client) {
    console.log('Client connected: ' + client.id);
    sockets.set(client.id, client);
    // Create periodical which ends a message to the client every 5 seconds
    var interval = setInterval(function () {
        client.emit('foo', { date: new Date().getTime() });
    }, 1000);
    // Success!  Now listen to messages to be received
    client.on('message', function (event) {
        console.log('Received message from client!', event);
    });
    client.on('disconnect', function () {
        clearInterval(interval);
        console.log('Client has disconnected: ' + client.id);
        let sock = sockets.get(client.id);
        if (sock && sock.routeId) {
            routes.get(sock.routeId)?.splice(routes.get(sock.routeId)?.indexOf(sock), 1);
            sockets.delete(client.id);
        }
    });

    client.on("hello", (data) => {
        if (data.routeId) {
            client.routeId = data.routeId;
            rts = routes.get(data.routeId) || [];
            rts.push(client);
            routes.set(data.routeId, rts);
            sockets.set(client.id, client);
        }
    });
    client.on("hereIam", (data) => {
        console.log({ data });
        sockets.get(data?.id)?.emit("hereIam", { ...data, date: new Date().getTime() });
    });
    client.on("whereUat", (data) => {
        routes.get(data?.routeId)?.forEach((socket) => {
            console.log({ idR: socket.id })
            socket.emit("whereUat", data);
        });
    });
});