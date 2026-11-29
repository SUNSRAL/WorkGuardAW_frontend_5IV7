import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import styles from "../../styles/IndexMipyme.module.css";
import { apiFetch } from "../../utils/api";
import Ruta from "../../components/RutaProtegida";
import TarjetaEmpresa from "../../components/tarjetaEmpresaVisPrev";

export default function PanelMipyme() {
  const router = useRouter();
  const [mipyme, setMipyme] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [subiendoFotoOrden, setSubiendoFotoOrden] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  const [archivoLogo, setArchivoLogo] = useState(null);
  const [previewLogoLocal, setPreviewLogoLocal] = useState("");

  const [form, setForm] = useState({
    descripcion: "",
    pagina_web: "",
    facebook: "",
    instagram: "",
    twitter: "",
  });

  useEffect(() => {
    if (!mensaje) return;
    const timer = setTimeout(() => {
      setMensaje(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [mensaje]);

  async function cargarPerfil() {
    try {
      const data = await apiFetch("/api/mipymes/mi-perfil");
      setMipyme(data);
      setForm({
        descripcion: data.descripcion || "",
        pagina_web: data.actividad?.pagina_web || "",
        facebook: data.actividad?.facebook || "",
        instagram: data.actividad?.instagram || "",
        twitter: data.actividad?.twitter || "",
      });
    } catch (err) {
      console.error("No se pudo cargar el perfil:", err);
      setMensaje({
        tipo: "error",
        texto: err.message || "No se pudo cargar tu perfil.",
      });
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarPerfil();
  }, []);

  function manejarCambio(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setMensaje(null);
  }

  function seleccionarLogo(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMensaje({ tipo: "error", texto: "El logotipo debe ser JPG, PNG o WEBP." });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setMensaje({ tipo: "error", texto: "El logotipo no debe superar 2 MB." });
      return;
    }
    setArchivoLogo(file);
    setPreviewLogoLocal(URL.createObjectURL(file));
    setMensaje(null);
  }

  async function guardarCambios(e, enviarRevision = false) {
    if (e) e.preventDefault();
    setMensaje(null);

    if (enviarRevision && form.descripcion.trim().length < 15) {
      setMensaje({
        tipo: "error",
        texto: "Escribe una descripción de al menos 15 caracteres.",
      });
      return;
    }

    try {
      if (enviarRevision) setEnviando(true);
      else setGuardando(true);

      const fd = new FormData();
      fd.append("descripcion", form.descripcion.trim());
      fd.append("pagina_web", form.pagina_web.trim());
      fd.append("facebook", form.facebook.trim());
      fd.append("instagram", form.instagram.trim());
      fd.append("twitter", form.twitter.trim());
      fd.append("enviar_a_revision", String(enviarRevision));
      if (archivoLogo) fd.append("logo", archivoLogo);

      const resp = await apiFetch("/api/mipymes/mi-perfil", {
        method: "PUT",
        body: fd,
      });

      setMipyme(resp.mipyme);
      setArchivoLogo(null);
      setPreviewLogoLocal("");
      setMensaje({ tipo: "exito", texto: resp.mensaje });
    } catch (err) {
      setMensaje({
        tipo: "error",
        texto: err.message || "Error al guardar cambios.",
      });
    } finally {
      setGuardando(false);
      setEnviando(false);
    }
  }

  async function subirFotoEstablecimiento(e, orden) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMensaje({ tipo: "error", texto: "Formato de foto no válido." });
      return;
    }

    try {
      setSubiendoFotoOrden(orden);
      setMensaje(null);
      const fd = new FormData();
      fd.append("orden", String(orden));
      fd.append("foto", file);

      const resp = await apiFetch("/api/mipymes/mi-perfil/fotos", {
        method: "POST",
        body: fd,
      });

      await cargarPerfil();
      setMensaje({ tipo: "exito", texto: resp.mensaje });
    } catch (err) {
      setMensaje({ tipo: "error", texto: err.message || "Error al subir foto." });
    } finally {
      setSubiendoFotoOrden(null);
    }
  }

  async function eliminarFoto(idFoto) {
    try {
      setMensaje(null);
      await apiFetch(`/api/mipymes/mi-perfil/fotos/${idFoto}`, {
        method: "DELETE",
      });
      await cargarPerfil();
      setMensaje({ tipo: "exito", texto: "Fotografía eliminada." });
    } catch (err) {
      setMensaje({ tipo: "error", texto: err.message || "Error al eliminar." });
    }
  }

  async function cerrarSesion() {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    } finally {
      router.push("/login");
    }
  }

  const estatus = mipyme?.estatus_verificacion || "BORRADOR_PERFIL";
  const logoMostrado = previewLogoLocal || mipyme?.logo_url || "";
  const fotosActuales = mipyme?.fotos_mipyme || [];

  const empresaParaVistaPrevia = {
    ...mipyme,
    logo_url: logoMostrado,
    descripcion: form.descripcion,
    fotos_mipyme: fotosActuales,
  };

  return (
    <Ruta rolPermitido="mipyme">
      <main className={styles.contenedor}>
        <header className={styles.header}>
          <img
            src="/img/logo.png"
            alt="WorkGuard"
            className={styles.logo}
            onClick={() => router.push("/")}
          />
          <div className={styles.infoUsuario}>
            <span>{mipyme?.nombre_comercial}</span>
            <button
              type="button"
              className={styles.botonSalir}
              onClick={cerrarSesion}
            >
              Cerrar Sesión
            </button>
          </div>
        </header>

        <div className={styles.contenidoPrincipal}>
          <div className={styles.cabeceraPagina}>
            <h1 className={styles.tituloPrincipalPagina}>
              {estatus === "BORRADOR_PERFIL" && "Paso Final Pendiente: Personaliza tu Tarjeta Pública"}
              {estatus === "PENDIENTE_REVISION" && "Perfil en Auditoría por el Administrador"}
              {estatus === "APROBADA" && "Sello WorkGuard Activo en el Directorio"}
              {estatus === "RECHAZADA" && "Solicitud Rechazada con Observaciones"}
            </h1>
            <p className={styles.subtituloPrincipalPagina}>
              {estatus === "BORRADOR_PERFIL" && "Tus validaciones salieron aprobadas. Sube tu logotipo, fotos y descripción. Luego haz clic en 'Enviar a revisión oficial'."}
              {estatus === "PENDIENTE_REVISION" && "Tu solicitud fue enviada y está siendo verificada antes de aparecer en el directorio."}
              {estatus === "APROBADA" && "Tu empresa ya cuenta con su tarjeta completa y Sello WorkGuard visible."}
              {estatus === "RECHAZADA" && `Motivo indicado: ${mipyme?.motivo_rechazo || "Sin especificar."} Corrige y vuelve a enviar.`}
            </p>
          </div>

          <div className={styles.gridProporcion34_14}>
            {/* COLUMNA IZQUIERDA (3/4): FORMULARIO Y VISTA PREVIA */}
            <section className={styles.seccionColumna}>
              <form
                onSubmit={(e) => guardarCambios(e, false)}
                className={styles.formularioPerfil}
              >
                <div className={styles.contenedorHorizontalFormPreview}>
                  {/* Formulario Izquierda */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div className={styles.grupo}>
                      <label htmlFor="logo_file">Logotipo de la Empresa (JPG, PNG, WEBP)</label>
                      <div className={styles.inputLogotipoCustom}>
                        <input
                          id="logo_file"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={seleccionarLogo}
                        />
                      </div>
                    </div>

                    <div className={styles.grupo}>
                      <label htmlFor="descripcion">Descripción Comercial y Servicios *</label>
                      <textarea
                        id="descripcion"
                        name="descripcion"
                        placeholder="Describe brevemente a qué se dedica tu empresa..."
                        value={form.descripcion}
                        onChange={manejarCambio}
                        required
                      />
                    </div>

                    <div className={styles.gridRedes}>
                      <div className={styles.grupo}>
                        <label htmlFor="pagina_web">Sitio Web</label>
                        <input
                          id="pagina_web"
                          type="text"
                          name="pagina_web"
                          placeholder="https://..."
                          value={form.pagina_web}
                          onChange={manejarCambio}
                        />
                      </div>
                      <div className={styles.grupo}>
                        <label htmlFor="facebook">Facebook</label>
                        <input
                          id="facebook"
                          type="text"
                          name="facebook"
                          placeholder="fb.com/..."
                          value={form.facebook}
                          onChange={manejarCambio}
                        />
                      </div>
                    </div>

                    <div className={styles.gridRedes}>
                      <div className={styles.grupo}>
                        <label htmlFor="instagram">Instagram</label>
                        <input
                          id="instagram"
                          type="text"
                          name="instagram"
                          placeholder="@..."
                          value={form.instagram}
                          onChange={manejarCambio}
                        />
                      </div>
                      <div className={styles.grupo}>
                        <label htmlFor="twitter">X (Twitter)</label>
                        <input
                          id="twitter"
                          type="text"
                          name="twitter"
                          placeholder="@..."
                          value={form.twitter}
                          onChange={manejarCambio}
                        />
                      </div>
                    </div>

                    <div className={styles.seccionFotosCompactas}>
                      <label>Fotografías del Establecimiento (máx. 3)</label>
                      <div className={styles.contenedorGridFotosHorizontal}>
                        {[1, 2, 3].map((orden) => {
                          const fotoExistente = fotosActuales.find(
                            (f) => Number(f.orden) === orden,
                          );
                          const subiendoEsta = subiendoFotoOrden === orden;
                          return (
                            <div key={orden} className={styles.cajaFotoItemMini}>
                              {fotoExistente ? (
                                <>
                                  <img
                                    src={fotoExistente.url_imagen}
                                    alt={`Foto ${orden}`}
                                    style={{
                                      width: "100%",
                                      height: "30px",
                                      objectFit: "cover",
                                      borderRadius: "3px",
                                      marginBottom: "2px",
                                    }}
                                  />
                                  <label
                                    style={{
                                      fontSize: "0.58rem",
                                      color: "#0B162C",
                                      fontWeight: "800",
                                      cursor: "pointer",
                                      display: "block",
                                      marginBottom: "1px",
                                    }}
                                  >
                                    {subiendoEsta ? "..." : "Cambiar"}
                                    <input
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp"
                                      style={{ display: "none" }}
                                      onChange={(e) =>
                                        subirFotoEstablecimiento(e, orden)
                                      }
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    className={styles.btnMiniEliminar}
                                    onClick={() =>
                                      eliminarFoto(fotoExistente.id_foto)
                                    }
                                  >
                                    Quitar
                                  </button>
                                </>
                              ) : (
                                <label
                                  style={{
                                    cursor: "pointer",
                                    display: "flex",
                                    flexDirection: "column",
                                    justifyContent: "center",
                                    alignItems: "center",
                                    height: "44px",
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: "0.6rem",
                                      color: "#64748B",
                                      fontWeight: "700",
                                    }}
                                  >
                                    Foto {orden}
                                  </span>
                                  <span
                                    style={{
                                      fontSize: "0.58rem",
                                      color: "#DCA443",
                                      fontWeight: "800",
                                    }}
                                  >
                                    {subiendoEsta ? "..." : "+ Subir"}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    style={{ display: "none" }}
                                    onChange={(e) =>
                                      subirFotoEstablecimiento(e, orden)
                                    }
                                  />
                                </label>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Vista Previa Derecha con Tarjeta Informativa Abajo para equilibrar */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    <div>
                      <h3 style={{ margin: "0 0 6px 0", fontSize: "0.85rem", fontWeight: "800", color: "#0B162C" }}>
                        Vista Previa
                      </h3>
                      <div style={{ zoom: "0.82" }}>
                        <TarjetaEmpresa empresa={empresaParaVistaPrevia} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Acciones y Alerta como texto puro */}
                <div className={styles.accionesInferiores}>
                  <button
                    type="submit"
                    className={styles.botonSecundario}
                    disabled={guardando || enviando}
                  >
                    {guardando ? "Guardando..." : "Guardar Cambios"}
                  </button>

                  {(estatus === "BORRADOR_PERFIL" ||
                    estatus === "RECHAZADA") && (
                    <button
                      type="button"
                      className={styles.botonPrincipal}
                      onClick={(e) => guardarCambios(e, true)}
                      disabled={enviando || guardando}
                    >
                      {enviando ? "Enviando..." : "Enviar a revisión oficial"}
                    </button>
                  )}

                  {mensaje && (
                    <span
                      key={mensaje.texto}
                      className={`${styles.alertaTextoPuro} ${
                        mensaje.tipo === "exito"
                          ? styles.alertaTextoExito
                          : styles.alertaTextoError
                      }`}
                    >
                      {mensaje.texto}
                    </span>
                  )}
                </div>
              </form>
            </section>

            {/* COLUMNA DERECHA (1/4): IMAGEN AMBIENTAL SOLA (empresa_vf.png) */}
            <section className={styles.seccionColumna}>
              <div className={styles.contenedorImagenDerecha}>
                <img
                  src="/img/empresa_vf.png"
                  alt="WorkGuard Estilo"
                  className={styles.imagenDerechaEstilo}
                  onError={(e) => {
                    e.target.src = "/img/fondo.png";
                  }}
                />
              </div>
            </section>
          </div>
        </div>
      </main>
    </Ruta>
  );
}