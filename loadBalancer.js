class Server {
  constructor(id, capacityLimit) {
    this.id = id;
    this.capacityLimit = capacityLimit;
    this.currentConnections = 0;
  }

  addConnection() {
    if (this.currentConnections < this.capacityLimit) {
      this.currentConnections++;
      this.checkLoad();
      return true;
    }
    return false;
  }

  removeConnection() {
    if (this.currentConnections > 0) {
      this.currentConnections--;
    }
  }

  getLoadPercentage() {
    return (this.currentConnections / this.capacityLimit) * 100;
  }

  checkLoad() {
    const load = this.getLoadPercentage();
    if (load >= 80) {
      console.warn(`[ALERT] Server ${this.id} is approaching 100% CPU load! Current load: ${load.toFixed(2)}%`);
    }
  }
}

class LoadBalancer {
  constructor(servers) {
    this.servers = servers;
  }

  // Least Connections algorithm
  routeRequest() {
    // Find the server with the least connections
    let selectedServer = this.servers[0];
    for (let i = 1; i < this.servers.length; i++) {
      if (this.servers[i].currentConnections < selectedServer.currentConnections) {
        selectedServer = this.servers[i];
      }
    }

    return selectedServer;
  }
}

async function simulateRequests() {
  const capacityLimit = 20; // 20 capacity limit, meaning 16 connections = 80%
  const servers = [
    new Server('Server-1', capacityLimit),
    new Server('Server-2', capacityLimit),
    new Server('Server-3', capacityLimit)
  ];

  const loadBalancer = new LoadBalancer(servers);

  const simulateRequest = async (requestId) => {
    // Synchronously route and add connection to accurately reflect concurrent routing
    const server = loadBalancer.routeRequest();

    if (server.addConnection()) {
      console.log(`[Request ${requestId}] Routed to ${server.id} (Load: ${server.getLoadPercentage().toFixed(2)}%)`);

      // Random processing time between 100ms and 1000ms
      const processingTime = Math.floor(Math.random() * 900) + 100;
      await new Promise(resolve => setTimeout(resolve, processingTime));

      server.removeConnection();
      console.log(`[Request ${requestId}] Completed on ${server.id} (Load after: ${server.getLoadPercentage().toFixed(2)}%)`);
    } else {
      console.error(`[Request ${requestId}] Failed - ${server.id} is at capacity`);
    }
  };

  // Generate 50 concurrent requests
  const requests = Array.from({ length: 50 }, (_, i) => simulateRequest(i + 1));

  await Promise.all(requests);
  console.log('Simulation complete.');
}

simulateRequests();
