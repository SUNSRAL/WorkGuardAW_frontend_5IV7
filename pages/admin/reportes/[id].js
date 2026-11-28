import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Image from "next/image";
import RutaProtegida from "../../../components/RutaProtegida";
import { apiFetch } from "../../../utils/api.js";
import styles from "../../../styles/DetalleReporte.module.css";

export default function DetalleReporte() {
  const router = useRouter();
  const { id } = router.query;

  const [reporte, setReporte] = useState(null);
  const [motivoLN, setMotivoLN] = useState("");
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  /* ── Cargar detalle del reporte ── */
  useEffect(() => {
    if (!router.isReady || !id) return;

    async function cargarDetalle() {
      try {
        const datos = await apiFetch(`/api/reportes/${id}`);
        setReporte(datos);
      } catch (err) {
        setError(err.message);
      } finally {
        setCargando(false);
      }
    }
    cargarDetalle();
  }, [router.isReady, id]);

  /* ─ Enviar empresa a la Lista Negra ─ */
  const manejarEnviarListaNegra = async (e) => {
    e.preventDefault();
    setError(null);
    setExito(null);

    if (!motivoLN.trim()) {
      setError(
        "Escribe el motivo oficial para enviar la empresa a la lista negra.",
      );
      return;
    }

    setEnviando(true);
    try {
      await apiFetch(`/api/lista-negra/reportes/${id}`, {
        method: "POST",
        body: { motivo: motivoLN.trim() },
      });

      setExito(
        "Empresa enviada a la Lista Negra correctamente. Redirigiendo...",
      );
      setReporte((prev) => ({
        ...prev,
        estado: "ACEPTADO",
        otro_motivo: motivoLN.trim(),
      }));

      setTimeout(() => {
        router.push("/admin");
      }, 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  /* ── Rechazar el reporte ── */
  const manejarRechazarReporte = async () => {
    setError(null);
    setExito(null);

    if (!motivoLN.trim()) {
      setError("Escribe el motivo por el cual se rechaza este reporte.");
      return;
    }

    setEnviando(true);
    try {
      await apiFetch(`/api/reportes/${id}/rechazar`, {
        method: "PATCH",
        body: { motivo: motivoLN.trim() },
      });

      setExito("El reporte fue rechazado y archivado. Redirigiendo...");
      setReporte((prev) => ({
        ...prev,
        estado: "RECHAZADO",
        otro_motivo: motivoLN.trim(),
      }));

      setTimeout(() => {
        router.push("/admin");
      }, 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  const formatearFecha = (iso) => {
    if (!iso) return "Sin fecha";
    return new Date(iso).toLocaleString("es-MX", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <RutaProtegida rolPermitido={["admin", "administrador"]}>
      <div className={styles.pageWrapper}>
        {/* ── HEADER FLAT ── */}
        <header className={styles.header}>
          <div className={styles.headerBrand}>
            <Image
              src="/img/logo.png"
              alt="Logo WorkGuard"
              width={40}
              height={40}
            />
            <div className={styles.headerLeft}>
              <span className={styles.adminLabel}>ADMIN GLOBAL</span>
              <h2 className={styles.panelTitle}>Detalle del Reporte #{id}</h2>
            </div>
          </div>
          <button
            className={styles.btnVolver}
            onClick={() => router.push("/admin")}
          >
            ← Volver a Reportes
          </button>
        </header>

        {/* ── MAIN ── */}
        <main className={styles.main}>
          <div className={styles.container}>
            {cargando && (
              <p className={styles.mensajeEstado}>
                Cargando información del reporte...
              </p>
            )}
            {error && <p className={styles.mensajeError}>⚠ {error}</p>}
            {exito && <p className={styles.mensajeExito}>✔ {exito}</p>}

            {!cargando && reporte && (
              <div className={styles.card}>
                {/* Estado y fecha */}
                <div className={styles.topRow}>
                  <span
                    className={`${styles.badgeEstado} ${
                      reporte.estado === "PENDIENTE"
                        ? styles.badgePendiente
                        : styles.badgeAceptado
                    }`}
                    style={
                      reporte.estado === "RECHAZADO"
                        ? { backgroundColor: "#fee2e2", color: "#b91c1c" }
                        : undefined
                    }
                  >
                    {reporte.estado}
                  </span>
                  <span className={styles.fecha}>
                    Reportado el: {formatearFecha(reporte.fecha_reporte)}
                  </span>
                </div>

                {/* Datos de la MiPyME */}
                <section className={styles.seccion}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <h3 className={styles.subtitulo}>Empresa Reportada</h3>
                      <p className={styles.datoPrincipal}>
                        {reporte.nombre_comercial}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        router.push({
                          pathname: `/mipyme/${reporte.id_mipyme}`,
                          query: { from_reporte: id },
                        })
                      }
                      style={{
                        backgroundColor: "#0f172a",
                        color: "#ffffff",
                        border: "1px solid #d4a359",
                        padding: "9px 14px",
                        borderRadius: "8px",
                        fontWeight: 600,
                        fontSize: "0.86rem",
                        cursor: "pointer",
                      }}
                    >
                      Ver detalle de la MiPyME →
                    </button>
                  </div>

                  <div
                    className={styles.gridDatos}
                    style={{ marginTop: "10px" }}
                  >
                    <span>
                      <strong>ID MiPyME:</strong> #{reporte.id_mipyme}
                    </span>
                    <span>
                      <strong>Tipo de persona:</strong>{" "}
                      {reporte.tipo_persona || "N/A"}
                    </span>
                    <span>
                      <strong>Trabajadores:</strong>{" "}
                      {reporte.numero_trabajadores ?? "N/A"}
                    </span>
                  </div>
                </section>

                {/* Datos del Consultor */}
                <section className={styles.seccion}>
                  <h3 className={styles.subtitulo}>
                    Reportado por (Consultor)
                  </h3>
                  <div className={styles.consultorBox}>
                    <img
                      src={reporte.consultor_foto || "/img/perfil.png"}
                      alt={reporte.consultor_usuario}
                      className={styles.avatar}
                      onError={(e) => {
                        e.target.src = "/img/perfil.png";
                      }}
                    />
                    <div>
                      <p className={styles.nombreConsultor}>
                        {reporte.consultor_nombre}
                      </p>
                      <p className={styles.metaConsultor}>
                        @{reporte.consultor_usuario} •{" "}
                        {reporte.consultor_correo}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Motivo y Descripción */}
                <section className={styles.seccion}>
                  <h3 className={styles.subtitulo}>Detalles de la Denuncia</h3>
                  <p className={styles.motivoTag}>
                    Motivo: {reporte.motivo}
                    {reporte.otro_motivo && reporte.estado === "PENDIENTE"
                      ? ` (${reporte.otro_motivo})`
                      : ""}
                  </p>
                  <div className={styles.descripcionBox}>
                    {reporte.descripcion}
                  </div>
                </section>

                {/* Evidencia PDF Adjunta */}
                <section className={styles.seccion}>
                  <h3 className={styles.subtitulo}>
                    Evidencia Documental (PDF)
                  </h3>
                  {Array.isArray(reporte.evidencias) &&
                  reporte.evidencias.length > 0 ? (
                    reporte.evidencias.map((ev) => (
                      <div
                        key={ev.id_archivo}
                        style={{
                          border: "1px solid #e2e8f0",
                          borderRadius: "10px",
                          padding: "12px",
                          backgroundColor: "#f8fafc",
                          marginTop: "8px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: ev.url ? "10px" : 0,
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 600,
                              fontSize: "0.9rem",
                              color: "#0f172a",
                            }}
                          >
                            📄 {ev.nombre_archivo}
                          </span>
                          {ev.url && (
                            <a
                              href={ev.url}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                color: "#b45309",
                                fontWeight: 700,
                                fontSize: "0.85rem",
                                textDecoration: "underline",
                              }}
                            >
                              Abrir PDF en pestaña nueva ↗
                            </a>
                          )}
                        </div>

                        {ev.url && (
                          <iframe
                            src={ev.url}
                            title={ev.nombre_archivo}
                            style={{
                              width: "100%",
                              height: "360px",
                              border: "1px solid #cbd5e1",
                              borderRadius: "8px",
                              backgroundColor: "#ffffff",
                            }}
                          />
                        )}
                      </div>
                    ))
                  ) : (
                    <p style={{ color: "#64748b", fontSize: "0.9rem" }}>
                      No se encontraron archivos adjuntos para este reporte.
                    </p>
                  )}
                </section>

                {/* Acción: Dictamen (solo si está PENDIENTE) */}
                <section className={styles.seccion}>
                  {reporte.estado === "PENDIENTE" ? (
                    <form onSubmit={manejarEnviarListaNegra}>
                      <h3 className={styles.subtitulo}>
                        Dictamen del Administrador
                      </h3>
                      <label
                        htmlFor="motivoLN"
                        style={{
                          display: "block",
                          fontSize: "0.9rem",
                          fontWeight: 600,
                          marginBottom: "6px",
                          color: "#0f172a",
                        }}
                      >
                        Motivo oficial de la resolución (visible en Lista Negra
                        si se aprueba):
                      </label>
                      <textarea
                        id="motivoLN"
                        rows={3}
                        className={styles.textarea}
                        placeholder="Escribe el fundamento de tu decisión (aprobar sanción o rechazar denuncia)..."
                        value={motivoLN}
                        onChange={(e) => setMotivoLN(e.target.value)}
                        required
                      />
                      <div
                        style={{
                          display: "flex",
                          gap: "12px",
                          flexWrap: "wrap",
                          marginTop: "10px",
                        }}
                      >
                        <button
                          type="submit"
                          disabled={enviando}
                          style={{
                            backgroundColor: "#dc2626",
                            color: "#ffffff",
                            border: "none",
                            padding: "10px 18px",
                            borderRadius: "8px",
                            fontWeight: 700,
                            cursor: enviando ? "not-allowed" : "pointer",
                          }}
                        >
                          {enviando
                            ? "Procesando..."
                            : "Aprobar y Enviar a Lista Negra"}
                        </button>
                        <button
                          type="button"
                          onClick={manejarRechazarReporte}
                          disabled={enviando}
                          style={{
                            backgroundColor: "#475569",
                            color: "#ffffff",
                            border: "none",
                            padding: "10px 18px",
                            borderRadius: "8px",
                            fontWeight: 700,
                            cursor: enviando ? "not-allowed" : "pointer",
                          }}
                        >
                          {enviando ? "Procesando..." : "Rechazar Reporte"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div>
                      <h3 className={styles.subtitulo}>Resolución Aplicada</h3>
                      <p style={{ color: "#0f172a", fontSize: "0.95rem" }}>
                        <strong>Motivo registrado:</strong>{" "}
                        {reporte.otro_motivo}
                      </p>
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        </main>
      </div>
    </RutaProtegida>
  );
}
