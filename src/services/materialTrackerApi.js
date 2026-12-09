import { mockClients, mockItems, mockModels } from "../data/mockData";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:1880/api/material-tracker";

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

let memoryModels = [...mockModels];
let memoryItems = [...mockItems];
let memoryClients = [...mockClients];

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Erro HTTP ${response.status}`);
  }

  if (response.status === 204) return null;
  return response.json();
}

function wait(value, ms = 250) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

export const materialTrackerApi = {

  async updateModelStatus(modelId, payload) {
  if (USE_MOCK) {
    memoryModels = memoryModels.map((model) =>
      model.id === modelId
        ? {
            ...model,
            status: payload.status,
            productionStartDate: payload.productionStartDate || "",
          }
        : model
    );

    return wait(memoryModels.find((model) => model.id === modelId));
  }

  return request(`/models/${modelId}/status`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
},

  async getModels() {
    if (USE_MOCK) return wait(memoryModels);
    return request("/models");
  },

  async getClients() {
    if (USE_MOCK) return wait(memoryClients);
    return request("/clients");
  },

  async getItemsByModel(modelId) {
    if (USE_MOCK) {
      return wait(memoryItems.filter((item) => item.modelId === modelId));
    }

    return request(`/models/${modelId}/items`);
  },

  async createModel(payload) {
    if (USE_MOCK) {
      const newModel = {
        id: crypto.randomUUID(),
        name: payload.name,
        status: "AWAITING PLAN",
        clientId: "sem-cliente",
        imageUrl: "",
      };

      memoryModels = [...memoryModels, newModel];
      return wait(newModel);
    }

    return request("/models", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async updateModelImage(modelId, imageUrl) {
    if (USE_MOCK) {
      memoryModels = memoryModels.map((model) =>
        model.id === modelId ? { ...model, imageUrl } : model
      );

      return wait(memoryModels.find((model) => model.id === modelId));
    }

    return request(`/models/${modelId}/image`, {
      method: "PUT",
      body: JSON.stringify({ imageUrl }),
    });
  },

  async updateModelClient(modelId, clientId) {
    if (USE_MOCK) {
      memoryModels = memoryModels.map((model) =>
        model.id === modelId ? { ...model, clientId } : model
      );

      return wait(memoryModels.find((model) => model.id === modelId));
    }

    return request(`/models/${modelId}/client`, {
      method: "PUT",
      body: JSON.stringify({ clientId }),
    });
  },

  async createItem(payload) {
    if (USE_MOCK) {
      const newItem = {
        id: crypto.randomUUID(),
        ...payload,
      };

      memoryItems = [...memoryItems, newItem];
      return wait(newItem);
    }

    return request("/items", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async updateItem(itemId, payload) {
    if (USE_MOCK) {
      memoryItems = memoryItems.map((item) =>
        item.id === itemId ? { ...item, ...payload } : item
      );

      return wait(memoryItems.find((item) => item.id === itemId));
    }

    return request(`/items/${itemId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  async deleteItem(itemId) {
    if (USE_MOCK) {
      memoryItems = memoryItems.filter((item) => item.id !== itemId);
      return wait({ ok: true });
    }

    return request(`/items/${itemId}`, {
      method: "DELETE",
    });
  },

  async uploadModelImage(modelId, file) {
  if (USE_MOCK) {
    return wait({
      id: modelId,
      imageUrl: URL.createObjectURL(file),
    });
  }

  const fileData = await fileToBase64(file);

  return request(`/models/${modelId}/image/upload`, {
    method: "POST",
    body: JSON.stringify({
      fileName: file.name,
      fileType: file.type,
      fileData,
    }),
  });
},

async deleteModel(modelId) {
  if (USE_MOCK) {
    memoryModels = memoryModels.filter((model) => model.id !== modelId);
    memoryItems = memoryItems.filter((item) => item.modelId !== modelId);
    return wait({ ok: true });
  }

  return request(`/models/${modelId}`, {
    method: "DELETE",
  });
},

};

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Erro ao ler arquivo."));

    reader.readAsDataURL(file);
  });
}