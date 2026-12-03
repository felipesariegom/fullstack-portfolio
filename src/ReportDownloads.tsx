import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import {
  buildReport,
  downloadReport,
  type ReportContext,
  type ReportKind,
} from "./reports";

export default function ReportDownloads({
  context,
}: {
  context: ReportContext;
}) {
  const [notice, setNotice] = useState("");
  function download(kind: ReportKind) {
    try {
      const report = buildReport(kind, context);
      downloadReport(report);
      setNotice(`Descarga preparada: ${report.filename}`);
    } catch {
      setNotice(
        "No se pudo preparar el archivo. Intenta descargarlo nuevamente.",
      );
    }
  }
  return (
    <details className="report-downloads">
      <summary>
        <Download size={19} aria-hidden="true" />
        <span>Descargar reportes</span>
        <small>CSV con los filtros actuales</small>
      </summary>
      <div className="report-body">
        <p className="metrics-note">
          Los archivos incluyen fecha de generación, alcance y origen de los
          datos. Los filtros de proyecto afectan a compromisos; los de endpoint
          y periodo, a eventos.
        </p>
        <div className="report-buttons">
          <button
            className="button outline"
            onClick={() => download("summary")}
          >
            <FileSpreadsheet size={18} />
            Resumen de métricas
          </button>
          <button
            className="button outline"
            onClick={() => download("commitments")}
          >
            <Download size={18} />
            Compromisos filtrados ({context.commitments.length})
          </button>
          <button className="button outline" onClick={() => download("events")}>
            <Download size={18} />
            Eventos filtrados ({context.events.length})
          </button>
        </div>
        {notice && (
          <p className="report-notice" role="status">
            {notice}
          </p>
        )}
        <p className="metrics-note report-footnote">
          Si no hay registros, el archivo de detalle contendrá solo sus
          encabezados. Compatible con Excel y otras hojas de cálculo.
        </p>
      </div>
    </details>
  );
}
