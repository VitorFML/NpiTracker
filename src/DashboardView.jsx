import {
  Activity,
  Box,
  CheckCircle2,
  Grid2X2,
} from "lucide-react";
import { STATUS, TRACKING_COLUMNS } from "./data/mockData";

const STAGE_CARDS = [
  {
    label: "Design",
    key: "design",
    percent: "25%",
  },
  {
    label: "Quotation",
    key: "cotacao",
    percent: "50%",
  },
  {
    label: "Sample",
    key: "amostra",
    percent: "75%",
  },
  {
    label: "Jabil Approval",
    key: "aprCliente",
    percent: "100%",
  },
];

function calculateItemProgress(item) {
  const validColumns = TRACKING_COLUMNS.filter(
    (column) => item[column.key] !== STATUS.NAO_APLICAVEL
  );

  if (validColumns.length === 0) return 100;

  const completed = validColumns.filter(
    (column) => item[column.key] === STATUS.CONCLUIDO
  ).length;

  return Math.round((completed / validColumns.length) * 100);
}

function calculateModelProgress(items) {
  if (!items || items.length === 0) return 0;

  const total = items.reduce((sum, item) => {
    return sum + calculateItemProgress(item);
  }, 0);

  return Math.round(total / items.length);
}

function CircularProgress({ value, size = "normal" }) {
  const safeValue = Math.max(0, Math.min(100, Number(value || 0)));

  return (
    <div
      className={`dashboard-circle dashboard-circle-${size}`}
      style={{
        background: `conic-gradient(var(--blue-dark) ${safeValue * 3.6}deg, #e8edf3 0deg)`,
      }}
    >
      <div className="dashboard-circle-inner">
        <strong>{safeValue}%</strong>
        <span>COMPLETO</span>
      </div>
    </div>
  );
}

function DashboardMetric({ icon, value, label }) {
  return (
    <section className="dashboard-metric">
      <div className="dashboard-metric-icon">{icon}</div>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </section>
  );
}

function formatDate(date) {
  if (!date) return "SEM DATA";

  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

function getDaysUntilProduction(date) {
  if (!date) return null;

  const [year, month, day] = date.split("-").map(Number);

  const productionDate = new Date(year, month - 1, day);
  productionDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffMs = productionDate.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function getProductionCountdownInfo(date) {
  const days = getDaysUntilProduction(date);

  if (days === null) {
    return {
      text: "Sem data de produção definida",
      className: "production-countdown neutral",
    };
  }

  if (days < 0) {
    return {
      text: `Produção atrasada há ${Math.abs(days)} dia(s)`,
      className: "production-countdown danger",
    };
  }

  if (days === 0) {
    return {
      text: "Produção prevista para hoje",
      className: "production-countdown warning",
    };
  }

  if (days === 1) {
    return {
      text: "Falta 1 dia para início da produção",
      className: "production-countdown warning",
    };
  }

  return {
    text: `Faltam ${days} dias para início da produção`,
    className: "production-countdown success",
  };
}

function getProductionDateStatusClass(date) {
  const days = getDaysUntilProduction(date);

  if (days === null) return "neutral";
  if (days < 0) return "danger";
  if (days === 0 || days === 1) return "warning";

  return "success";
}

export default function DashboardView({
  models,
  dashboardItemsByModel,
  dashboardLoading,
  onOpenTracker,
}) {
  const activeModels = models || [];

  const modelCards = activeModels.map((model) => {
    const modelItems = dashboardItemsByModel[model.id] || [];

    return {
      ...model,
      items: modelItems,
      progress: calculateModelProgress(modelItems),
      itemCount: modelItems.length,
    };
  });

  const allItems = modelCards.flatMap((model) => model.items);

  const overallProgress =
    modelCards.length === 0
      ? 0
      : Math.round(
          modelCards.reduce((sum, model) => sum + model.progress, 0) /
            modelCards.length
        );

  const itemsInDevelopment = allItems.filter(
    (item) => calculateItemProgress(item) < 100
  ).length;

  const jabilApprovals = allItems.filter(
    (item) => item.aprCliente === STATUS.CONCLUIDO
  ).length;

  const launches = modelCards
    .filter(
      (model) =>
        model.status === "PRODUCTION START" && model.productionStartDate
    )
    .sort((a, b) =>
      String(a.productionStartDate).localeCompare(String(b.productionStartDate))
    );

  return (
    <section className="dashboard-page">
      <div className="dashboard-title-row">
        <div>
          <span className="dashboard-eyebrow">VISÃO GERAL</span>
          <h1>NPI - Progresso de Materiais</h1>
        </div>

      </div>

      <section className="dashboard-overview-card">
        <div className="dashboard-main-progress">
          <CircularProgress value={overallProgress} size="large" />
        </div>

        <div className="dashboard-overview-content">
          <div className="dashboard-metrics-grid">
            <DashboardMetric
              icon={<Grid2X2 size={22} />}
              value={activeModels.length}
              label="MODELOS ATIVOS"
            />

            <DashboardMetric
              icon={<Activity size={22} />}
              value={itemsInDevelopment}
              label="ITENS EM DESENVOLVIMENTO"
            />

          </div>

        </div>
      </section>

      <section className="dashboard-section-header">
        <h2>Progresso individual</h2>
      </section>

      {dashboardLoading ? (
        <div className="dashboard-empty">Carregando dashboard...</div>
      ) : (
        <section className="dashboard-model-grid">
          {modelCards.map((model) => (
              <article className="dashboard-model-card" key={model.id}>
                <div className="dashboard-model-card-header">
                  <div>
                    <h3>{model.name}</h3>
                    <p>{model.itemCount} itens</p>
                  </div>

                  <span
                    className={
                      model.productionStartDate
                        ? `dashboard-date-badge ${getProductionDateStatusClass(
                            model.productionStartDate
                          )}`
                        : "dashboard-date-badge neutral"
                    }
                  >
                    {formatDate(model.productionStartDate)}
                  </span>
                </div>

                <CircularProgress value={model.progress} />

                {model.productionStartDate && (
                  <p
                    className={
                      getProductionCountdownInfo(model.productionStartDate).className
                    }
                  >
                    {getProductionCountdownInfo(model.productionStartDate).text}
                  </p>
                )}
              </article>
          ))}
        </section>
      )}

      <section className="dashboard-roadmap">
        <h2>Modelos Com Produção Prevista</h2>
        <p>
          {launches.length} modelo(s) com data de início confirmada.
        </p>

{launches.length === 0 ? (
  <div className="dashboard-empty">
    Nenhum modelo possui data de início de produção definida. Acesse o
    tracker para configurar.
  </div>
) : (
  <div className="production-card-grid">
    {launches.map((model) => (
      <article className="production-model-card" key={model.id}>
        <div className="production-model-header">
          <div>
            <h3>{model.name}</h3>
            <p>{model.itemCount} item(ns)</p>
          </div>

        </div>

        <div className="production-model-image-box">
          {model.imageUrl ? (
            <img
              src={model.imageUrl}
              alt={`Imagem do modelo ${model.name}`}
            />
          ) : (
            <div className="production-model-empty-image">
              <Box size={28} />
              <span>Sem imagem</span>
            </div>
          )}
        </div>

        <div className="production-model-footer">
          <span>Production Start</span>
          <strong>{model.progress}% completo</strong>
        </div>
      </article>
    ))}
  </div>
)}
      </section>
    </section>
  );
}