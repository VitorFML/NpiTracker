import { useEffect, useMemo, useState } from "react";
import DashboardView from "./DashboardView.jsx";
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  ImagePlus,
  Link as LinkIcon,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
  MoreVertical,
} from "lucide-react";
import { STATUS, STATUS_LABEL, TRACKING_COLUMNS } from "./data/mockData";
import { materialTrackerApi } from "./services/materialTrackerApi";

const EMPTY_ITEM = {
  partNumber: "",
  item: "",
  design: STATUS.PENDENTE,
  replRf: STATUS.PENDENTE,
  cotacao: STATUS.PENDENTE,
  aprLayout: STATUS.PENDENTE,
  amostra: STATUS.PENDENTE,
  aprJa: STATUS.PENDENTE,
  ferramental: STATUS.PENDENTE,
  aprCliente: STATUS.PENDENTE,
  po: STATUS.PENDENTE,
  previsao: "",
  remark: "",
  obs: "",
  discontinued: false,
  highlighted: false,
};

function calculateProgress(item) {
  const validColumns = TRACKING_COLUMNS.filter(
    (column) => item[column.key] !== STATUS.NAO_APLICAVEL
  );

  if (validColumns.length === 0) return 100;

  const completed = validColumns.filter(
    (column) => item[column.key] === STATUS.CONCLUIDO
  ).length;

  return Math.round((completed / validColumns.length) * 100);
}

function getRowStatus(item) {
  if (item.discontinued) return "descontinuado";

  const progress = calculateProgress(item);

  if (progress === 100) return "concluido";

  const hasPending = TRACKING_COLUMNS.some(
    (column) => item[column.key] === STATUS.PENDENTE
  );

  return hasPending ? "atencao" : "pendente";
}

function formatDateToInput(date) {
  if (!date) return "";
  return date.slice(0, 10);
}

function StatusControl({ value, onChange }) {
  return (
    <select
      className={`status-select status-${value}`}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      title={STATUS_LABEL[value]}
    >
      <option value={STATUS.CONCLUIDO}>Concluído</option>
      <option value={STATUS.PENDENTE}>Pendente</option>
      <option value={STATUS.NAO_APLICAVEL}>N/A</option>
    </select>
  );
}

function SummaryCard({ icon, label, value }) {
  return (
    <section className="summary-card">
      <div className="summary-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </section>
  );
}

function App() {
  const [models, setModels] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedModelId, setSelectedModelId] = useState("");
  const [items, setItems] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [showNewItemModal, setShowNewItemModal] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_ITEM);
  const [newModelName, setNewModelName] = useState("");
  const [openActionMenuId, setOpenActionMenuId] = useState("");
  const [hoveredItem, setHoveredItem] = useState(null);
const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
const [currentView, setCurrentView] = useState("tracker");
const [dashboardItemsByModel, setDashboardItemsByModel] = useState({});
const [dashboardLoading, setDashboardLoading] = useState(false);

  const selectedModel = useMemo(
    () => models.find((model) => model.id === selectedModelId),
    [models, selectedModelId]
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const text = `${item.partNumber} ${item.item}`.toLowerCase();
      const matchesSearch = text.includes(searchText.toLowerCase());

      if (!matchesSearch) return false;
      if (statusFilter === "todos") return true;

      return getRowStatus(item) === statusFilter;
    });
  }, [items, searchText, statusFilter]);


function updateSelectedModelLocal(patch) {
  if (!selectedModel) return;

  setModels((current) =>
    current.map((model) =>
      model.id === selectedModel.id
        ? { ...model, ...patch }
        : model
    )
  );
}

async function handleModelStatusChange(status) {
  if (!selectedModel) return;

  if (status === "PRODUCTION START") {
    updateSelectedModelLocal({
      status: "PRODUCTION START",
      productionStartDate: selectedModel.productionStartDate || "",
    });

    if (!selectedModel.productionStartDate) {
      return;
    }
  }

  try {
    const updated = await materialTrackerApi.updateModelStatus(selectedModel.id, {
      status,
      productionStartDate:
        status === "PRODUCTION START"
          ? selectedModel.productionStartDate || ""
          : "",
    });

    setModels((current) =>
      current.map((model) =>
        model.id === selectedModel.id
          ? { ...model, ...updated }
          : model
      )
    );
  } catch (error) {
    console.error(error);
    alert("Erro ao atualizar status do modelo.");
  }
}

async function handleToggleHighlighted(item) {
  const newValue = !item.highlighted;

  try {
    await updateItem(item.id, { highlighted: newValue });
    setOpenActionMenuId("");
  } catch (error) {
    console.error(error);
    alert("Erro ao destacar item.");
  }
}

async function handleToggleDiscontinued(item) {
  const newValue = !item.discontinued;

  const confirmed = confirm(
    newValue
      ? `Deseja marcar o item ${item.partNumber} como descontinuado?`
      : `Deseja remover o status descontinuado do item ${item.partNumber}?`
  );

  if (!confirmed) return;

  try {
    await updateItem(item.id, { discontinued: newValue });
    setOpenActionMenuId("");
  } catch (error) {
    console.error(error);
    alert("Erro ao atualizar item.");
  }
}

async function handleProductionStartDateChange(date) {
  if (!selectedModel) return;

  updateSelectedModelLocal({
    status: "PRODUCTION START",
    productionStartDate: date,
  });

  if (!date) return;

  try {
    const updated = await materialTrackerApi.updateModelStatus(selectedModel.id, {
      status: "PRODUCTION START",
      productionStartDate: date,
    });

    setModels((current) =>
      current.map((model) =>
        model.id === selectedModel.id
          ? { ...model, ...updated }
          : model
      )
    );
  } catch (error) {
    console.error(error);
    alert("Erro ao salvar data de início da produção.");
  }
}

  const summary = useMemo(() => {
    const total = items.length;
    const progresses = items.map(calculateProgress);
    const average =
      progresses.length === 0
        ? 0
        : Math.round(progresses.reduce((sum, value) => sum + value, 0) / progresses.length);

    const completed = items.filter((item) => calculateProgress(item) === 100).length;
    const attention = items.filter((item) => getRowStatus(item) === "atencao").length;

    return { total, average, completed, attention };
  }, [items]);

  useEffect(() => {
  async function loadDashboardData() {
    if (currentView !== "dashboard") return;
    if (models.length === 0) return;

    try {
      setDashboardLoading(true);

      const entries = await Promise.all(
        models.map(async (model) => {
          const modelItems = await materialTrackerApi.getItemsByModel(model.id);
          return [model.id, modelItems];
        })
      );

      setDashboardItemsByModel(Object.fromEntries(entries));
    } catch (error) {
      console.error(error);
      alert("Erro ao carregar dados do dashboard.");
    } finally {
      setDashboardLoading(false);
    }
  }

  loadDashboardData();
}, [currentView, models]);

  useEffect(() => {
    async function loadInitialData() {
      try {
        setLoading(true);

        const [modelList, clientList] = await Promise.all([
          materialTrackerApi.getModels(),
          materialTrackerApi.getClients(),
        ]);

        setModels(modelList);
        setClients(clientList);

        if (modelList.length > 0) {
          setSelectedModelId(modelList[0].id);
        }
      } catch (error) {
        console.error(error);
        alert("Erro ao carregar dados iniciais.");
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, []);

  useEffect(() => {
    async function loadItems() {
      if (!selectedModelId) return;

      try {
        setLoading(true);
        const modelItems = await materialTrackerApi.getItemsByModel(selectedModelId);
        setItems(modelItems);
      } catch (error) {
        console.error(error);
        alert("Erro ao carregar itens do modelo.");
      } finally {
        setLoading(false);
      }
    }

    loadItems();
  }, [selectedModelId]);

  async function updateItem(itemId, patch) {
    const previousItems = items;

    setSavingId(itemId);
    setItems((current) =>
      current.map((item) => (item.id === itemId ? { ...item, ...patch } : item))
    );

    try {
      await materialTrackerApi.updateItem(itemId, patch);
    } catch (error) {
      console.error(error);
      setItems(previousItems);
      alert("Erro ao salvar alteração.");
    } finally {
      setSavingId("");
    }
  }

  async function handleCreateItem() {
    if (!newItem.partNumber.trim() || !newItem.item.trim()) {
      alert("Preencha o P.N. e a descrição do item.");
      return;
    }

    try {
      const created = await materialTrackerApi.createItem({
        ...newItem,
        modelId: selectedModelId,
      });

      setItems((current) => [...current, created]);
      setNewItem(EMPTY_ITEM);
      setShowNewItemModal(false);
    } catch (error) {
      console.error(error);
      alert("Erro ao adicionar componente.");
    }
  }

  async function handleDeleteItem(itemId) {
    const confirmed = confirm("Deseja realmente excluir este item?");
    if (!confirmed) return;

    const previousItems = items;
    setItems((current) => current.filter((item) => item.id !== itemId));

    try {
      await materialTrackerApi.deleteItem(itemId);
    } catch (error) {
      console.error(error);
      setItems(previousItems);
      alert("Erro ao excluir item.");
    }
  }

  async function handleCreateModel() {
    const name = newModelName.trim();

    if (!name) {
      alert("Informe o nome do modelo.");
      return;
    }

    try {
      const created = await materialTrackerApi.createModel({ name });
      setModels((current) => [...current, created]);
      setSelectedModelId(created.id);
      setNewModelName("");
    } catch (error) {
      console.error(error);
      alert("Erro ao criar modelo.");
    }
  }

  async function handleImageUrl() {
    if (!selectedModel) return;

    const imageUrl = prompt("Cole a URL da imagem do modelo:");
    if (!imageUrl) return;

    try {
      const updated = await materialTrackerApi.updateModelImage(selectedModel.id, imageUrl);
      setModels((current) =>
        current.map((model) => (model.id === selectedModel.id ? updated : model))
      );
    } catch (error) {
      console.error(error);
      alert("Erro ao salvar imagem.");
    }
  }
  async function handleDeleteModel() {
  if (!selectedModel) return;

  const confirmed = confirm(
    `Deseja realmente excluir o modelo ${selectedModel.name}? Os itens vinculados a ele também sairão da tela.`
  );

  if (!confirmed) return;

  try {
    await materialTrackerApi.deleteModel(selectedModel.id);

    const updatedModels = models.filter(
      (model) => model.id !== selectedModel.id
    );

    setModels(updatedModels);

    if (updatedModels.length > 0) {
      setSelectedModelId(updatedModels[0].id);
    } else {
      setSelectedModelId("");
      setItems([]);
    }
  } catch (error) {
    console.error(error);
    alert("Erro ao excluir modelo.");
  }
}

async function handleLocalImage(event) {
  if (!selectedModel) return;

  const file = event.target.files?.[0];
  if (!file) return;

  const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    alert("Formato inválido. Use PNG, JPG, JPEG ou WEBP.");
    return;
  }

  const maxSizeBytes = 5 * 1024 * 1024;

  if (file.size > maxSizeBytes) {
    alert("Imagem muito grande. Limite máximo: 5MB.");
    return;
  }

  try {
    const updated = await materialTrackerApi.uploadModelImage(
      selectedModel.id,
      file
    );

    setModels((current) =>
      current.map((model) =>
        model.id === selectedModel.id ? updated : model
      )
    );
  } catch (error) {
    console.error(error);
    alert("Erro ao fazer upload da imagem.");
  } finally {
    event.target.value = "";
  }
}

  async function handleClientChange(clientId) {
    if (!selectedModel) return;

    try {
      const updated = await materialTrackerApi.updateModelClient(
        selectedModel.id,
        clientId
      );

      setModels((current) =>
        current.map((model) => (model.id === selectedModel.id ? updated : model))
      );
    } catch (error) {
      console.error(error);
      alert("Erro ao vincular cliente.");
    }
  }

  if (loading && models.length === 0) {
    return <div className="loading-screen">Carregando Material Tracker...</div>;
  }

  return (
  <main className="page">
    <header className="jabil-header">
      <div className="jabil-header-left">
        <div className="jabil-logo">JABIL</div>
        <div>
          <h1>Material Tracker</h1>
        </div>
      </div>

      <div className="jabil-header-right">
  <button
    type="button"
    className="jabil-dashboard-button"
    onClick={() =>
      setCurrentView(currentView === "dashboard" ? "tracker" : "dashboard")
    }
  >
    {currentView === "dashboard" ? "TRACKER" : "DASHBOARD"}
  </button>

  <span className="jabil-selected-model">
  {"BEM VINDO!"}
</span>
</div>
      
    </header>

{currentView === "dashboard" ? (
  <DashboardView
    models={models}
    dashboardItemsByModel={dashboardItemsByModel}
    dashboardLoading={dashboardLoading}
    onOpenTracker={() => setCurrentView("tracker")}
  />
) : (
  <section className="tracker-view">
    <header className="top-summary">
        <SummaryCard
          icon={<Box size={22} />}
          label="TOTAL DE ITENS"
          value={summary.total}
        />
        <SummaryCard
          icon={<TrendingUp size={22} />}
          label="ANDAMENTO MÉDIO"
          value={`${summary.average}%`}
        />
        <SummaryCard
          icon={<CheckCircle2 size={22} />}
          label="CONCLUÍDOS (100%)"
          value={summary.completed}
        />
        <SummaryCard
          icon={<AlertTriangle size={22} />}
          label="CRÍTICOS / ATENÇÃO"
          value={summary.attention}
        />

        <section className="model-selector-card">
          <span>MODELO SELECIONADO</span>

          <div className="model-actions">
            <select
              value={selectedModelId}
              onChange={(event) => setSelectedModelId(event.target.value)}
            >
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} ({model.id === selectedModelId ? items.length : model.itemCount || 0})
                </option>
              ))}
            </select>

            <button className="icon-button" onClick={handleCreateModel} title="Criar modelo">
              <Plus size={20} />
            </button>

              <button
                className="icon-button danger"
                onClick={handleDeleteModel}
                title="Excluir modelo"
              >
                <Trash2 size={18} />
              </button>
          </div>

          <input
            className="new-model-input"
            value={newModelName}
            onChange={(event) => setNewModelName(event.target.value)}
            placeholder="Novo modelo..."
          />
        </section>
      </header>

      <section className="section-title-row">
        <p>
          Exibindo materiais do modelo <strong>{selectedModel?.name || "-"}</strong>
        </p>

        <div className="section-buttons">

          <button className="primary-button" onClick={() => setShowNewItemModal(true)}>
            <Plus size={18} />
            Adicionar Componente
          </button>
        </div>
      </section>

      <section className="model-panel">
        <div className="model-image-box">
          {selectedModel?.imageUrl ? (
            <img src={selectedModel.imageUrl} alt={`Imagem do modelo ${selectedModel.name}`} />
          ) : (
            <div className="empty-image">
              <ImagePlus size={44} />
              <span>Sem imagem</span>
            </div>
          )}
        </div>

        <div className="model-info">
          <div className="model-title">
            <strong>{selectedModel?.name}</strong>
            <span>{selectedModel?.status}</span>
          </div>

          <div className="model-toolbar">

            <label className="secondary-button small upload-label">
              <Upload size={15} />
              Upload
              <input type="file" accept="image/*" onChange={handleLocalImage} />
            </label>

         <div className="model-status-row">
            <select
              className="small-select model-status-select"
              value={selectedModel?.status || "AWAITING PLAN"}
              onChange={(event) => handleModelStatusChange(event.target.value)}
            >
              <option value="AWAITING PLAN">Awaiting Plan</option>
              <option value="PRODUCTION START">Production Start</option>
            </select>

            {selectedModel?.status === "PRODUCTION START" && (
              <div className="production-start-date-field">
                <label>Início:</label>
                <input
                  type="date"
                  value={selectedModel?.productionStartDate || ""}
                  onChange={(event) =>
                    handleProductionStartDateChange(event.target.value)
                  }
                />
              </div>
            )}
          </div>

          {selectedModel?.status === "PRODUCTION START" && selectedModel?.productionStartDate && (
              <span className="production-date-badge">
                Início: {selectedModel.productionStartDate}
              </span>
            )}
          </div>

          <div className="client-link-row">
            <label>CLIENTE VINCULADO:</label>
            <select
              value={selectedModel?.clientId || "sem-cliente"}
              onChange={(event) => handleClientChange(event.target.value)}
            >
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="filters-row">
        <div className="search-box">
          <Search size={18} />
          <input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Buscar por P.N. ou nome do item..."
          />
        </div>

        <select
          className="filter-select"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="todos">Todos os itens</option>
          <option value="concluido">Concluído</option>
          <option value="atencao">Não Concluídos</option>
        </select>

        <div className="quick-filters">
        </div>
      </section>

      <section className="table-card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>P.N.</th>
                <th>ITEM</th>
                {TRACKING_COLUMNS.map((column) => (
                  <th key={column.key}>{column.label}</th>
                ))}
                <th>PREVISÃO</th>
                <th>ANDAMENTO</th>
                <th>REMARK</th>
                <th>OBS</th>
                <th>AÇÕES</th>
              </tr>
            </thead>

            <tbody>
              {filteredItems.map((item) => {
                const progress = calculateProgress(item);
                const rowStatus = getRowStatus(item);

                return (
                  <tr
                      key={item.id}
                      className={
                        item.discontinued
                          ? "row-descontinuado"
                          : item.highlighted
                            ? "row-highlighted"
                            : `row-${rowStatus}`
                      }
                    >
                    <td>
                        <input
                          className="cell-input part-number"
                          value={item.partNumber}
                          onMouseEnter={(event) => {
                            setHoveredItem(item);
                            setTooltipPosition({
                              x: event.clientX,
                              y: event.clientY,
                            });
                          }}
                          onMouseMove={(event) => {
                            setTooltipPosition({
                              x: event.clientX,
                              y: event.clientY,
                            });
                          }}
                          onMouseLeave={() => setHoveredItem(null)}
                          onChange={(event) =>
                            updateItem(item.id, { partNumber: event.target.value })
                          }
                        />
                      </td>

                    <td>
                      <textarea
                        className="cell-textarea item-name"
                        value={item.item}
                        onChange={(event) =>
                          updateItem(item.id, { item: event.target.value })
                        }
                      />
                    </td>

                    {TRACKING_COLUMNS.map((column) => (
                      <td key={column.key} className="status-cell">
                        <StatusControl
                          value={item[column.key]}
                          onChange={(value) => updateItem(item.id, { [column.key]: value })}
                        />
                      </td>
                    ))}

                    <td>
                      <input
                        className="cell-input date-input"
                        type="date"
                        value={formatDateToInput(item.previsao)}
                        onChange={(event) =>
                          updateItem(item.id, { previsao: event.target.value })
                        }
                      />
                    </td>

                    <td>
                      <div className="progress-cell">
                        <div className="progress-bar">
                          <span style={{ width: `${progress}%` }} />
                        </div>
                        <strong>{progress}%</strong>
                      </div>
                    </td>

                    <td>
                      <textarea
                        className="cell-textarea"
                        value={item.remark}
                        onChange={(event) =>
                          updateItem(item.id, { remark: event.target.value })
                        }
                      />
                    </td>

                    <td>
                      <textarea
                        className="cell-textarea"
                        value={item.obs}
                        onChange={(event) => updateItem(item.id, { obs: event.target.value })}
                      />
                    </td>

                          <td>
                        <div className="row-actions action-menu-wrapper">
                          {savingId === item.id && <span className="saving-dot" />}

                          <button
                            className="icon-button"
                            onClick={() =>
                              setOpenActionMenuId(openActionMenuId === item.id ? "" : item.id)
                            }
                            title="Mais opções"
                          >
                            <MoreVertical size={16} />
                          </button>

                          {openActionMenuId === item.id && (
                            <div className="row-action-menu">
                              <button onClick={() => handleToggleHighlighted(item)}>
                                {item.highlighted ? "Remover destaque" : "Destacar"}
                              </button>

                              <button onClick={() => handleToggleDiscontinued(item)}>
                                {item.discontinued ? "Remover descontinuado" : "Marcar como descontinuado"}
                              </button>
                            </div>
                          )}

                          <button
                            className="icon-button danger"
                            onClick={() => handleDeleteItem(item.id)}
                            title="Excluir item"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredItems.length === 0 && (
            <div className="empty-table">Nenhum item encontrado para os filtros atuais.</div>
          )}
        </div>
      </section>

          <ItemFloatingSummary item={hoveredItem} position={tooltipPosition} />

      {showNewItemModal && (
        <div className="modal-backdrop">
          <section className="modal-card">
            <div className="modal-header">
              <h2>Adicionar componente</h2>
              <button className="icon-button" onClick={() => setShowNewItemModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-grid">
              <label>
                P.N.
                <input
                  value={newItem.partNumber}
                  onChange={(event) =>
                    setNewItem((current) => ({
                      ...current,
                      partNumber: event.target.value,
                    }))
                  }
                  placeholder="Ex.: VB10000400D"
                />
              </label>

              <label>
                Item / descrição
                <input
                  value={newItem.item}
                  onChange={(event) =>
                    setNewItem((current) => ({
                      ...current,
                      item: event.target.value,
                    }))
                  }
                  placeholder="Descrição do componente"
                />
              </label>

              <label>
                Previsão
                <input
                  type="date"
                  value={newItem.previsao}
                  onChange={(event) =>
                    setNewItem((current) => ({
                      ...current,
                      previsao: event.target.value,
                    }))
                  }
                />
              </label>

              <label>
                Remark
                <textarea
                  value={newItem.remark}
                  onChange={(event) =>
                    setNewItem((current) => ({
                      ...current,
                      remark: event.target.value,
                    }))
                  }
                />
              </label>

              <label>
                Obs
                <textarea
                  value={newItem.obs}
                  onChange={(event) =>
                    setNewItem((current) => ({
                      ...current,
                      obs: event.target.value,
                    }))
                  }
                />
              </label>
            </div>

            <div className="modal-status-grid">
              {TRACKING_COLUMNS.map((column) => (
                <label key={column.key}>
                  {column.label}
                  <StatusControl
                    value={newItem[column.key]}
                    onChange={(value) =>
                      setNewItem((current) => ({
                        ...current,
                        [column.key]: value,
                      }))
                    }
                  />
                </label>
              ))}
            </div>

            <div className="modal-footer">
              <button className="secondary-button" onClick={() => setShowNewItemModal(false)}>
                Cancelar
              </button>
              <button className="primary-button" onClick={handleCreateItem}>
                Salvar componente
              </button>
            </div>
          </section>
        </div>
      )}
      </section>
)}
</main>
  );
  
}

function ItemFloatingSummary({ item, position }) {
  if (!item) return null;

  return (
    <div
      className="item-floating-summary"
      style={{
        left: position.x + 14,
        top: position.y - 14,
      }}
    >
      <strong>{item.partNumber}</strong>
      <p>{item.item}</p>

      <div className="floating-summary-grid">
        {TRACKING_COLUMNS.map((column) => (
          <div key={column.key} className="floating-summary-row">
            <span>{column.label}</span>
            <em className={`hover-status hover-status-${item[column.key]}`}>
              {STATUS_LABEL[item[column.key]]}
            </em>
          </div>
        ))}
      </div>
    </div>
  );
}


export default App;
