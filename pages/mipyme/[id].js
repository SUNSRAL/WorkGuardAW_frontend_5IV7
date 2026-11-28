import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { apiFetch } from "../../utils/api.js";
import {
  ArrowLeft,
  ShieldCheck,
  Briefcase,
  FileText,
  MapPin,
  ExternalLink,
  Building2,
  ChevronLeft,
  ChevronRight,
  Star,
  AlertTriangle,
  ThumbsUp,
  Send,
  MessageSquare,
} from "lucide-react";
import RutaProtegida from "../../components/RutaProtegida";
import styles from "../../styles/TarjetaDetalla.module.css";

export default function TarjetaDetallada() {
  const router = useRouter();
  const { id, from_reporte } = router.query;

  const [empresa, setEmpresa] = useState(null);
  const [esConsultor, setEsConsultor] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [fotoIdx, setFotoIdx] = useState(0);
  const [favorito, setFavorito] = useState(false);
  const [guardandoFav, setGuardandoFav] = useState(false);
  const [ordenComentarios, setOrdenComentarios] = useState("recent");
  const [nuevoComentario, setNuevoComentario] = useState("");
  const [enviandoComentario, setEnviandoComentario] = useState(false);
  const [comentarios, setComentarios] = useState([]);

  useEffect(() => {
    if (!router.isReady || !id) return;

    async function cargarTodo() {
      try {
        const sesion = await apiFetch("/api/auth/verificar").catch(() => null);
        const rolUsuario = sesion?.usuario?.rol || "";
        const soyConsultor = rolUsuario === "consultor";
        setEsConsultor(soyConsultor);

        const [datosEmpresa, datosComentarios, estadoFav] = await Promise.all([
          apiFetch(`/api/mipymes/${id}`),
          apiFetch(`/api/comentarios/mipyme/${id}`).catch(() => []),
          soyConsultor
            ? apiFetch(`/api/usuarios/consultores/favoritos/${id}`).catch(
                () => ({
                  guardado: false,
                }),
              )
            : Promise.resolve({ guardado: false }),
        ]);

        setEmpresa(datosEmpresa);
        setFavorito(Boolean(estadoFav?.guardado));

        if (Array.isArray(datosComentarios)) {
          setComentarios(
            datosComentarios.map((c) => {
              const autor =
                c.consultor?.nombre_completo ||
                c.consultor?.usuario ||
                "Consultor Verificado";
              const iniciales =
                autor
                  .split(" ")
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() || "")
                  .join("") || "CV";

              return {
                id: c.id_comentario,
                autor,
                iniciales,
                tiempo: c.fecha_creacion
                  ? new Date(c.fecha_creacion).toLocaleDateString("es-MX")
                  : "Reciente",
                texto: c.contenido || "",
                likes: c.likes ?? 0,
                liked: Boolean(c.liked),
              };
            }),
          );
        }
      } catch (err) {
        setError(err.message || "No se pudo cargar la ficha de la empresa.");
      } finally {
        setCargando(false);
      }
    }

    cargarTodo();
  }, [router.isReady, id]);

  const fotos = (() => {
    const urls = Array.isArray(empresa?.fotos_mipyme)
      ? empresa.fotos_mipyme
          .map((f) => f?.url_imagen)
          .filter(Boolean)
          .slice(0, 3)
      : [];
    return urls.length > 0 ? urls : ["/img/fondo.png"];
  })();

  const cambiarFoto = (direccion) => {
    setFotoIdx((prev) => (prev + direccion + fotos.length) % fotos.length);
  };

  const toggleFavorito = async () => {
    if (!esConsultor || guardandoFav) return;
    setGuardandoFav(true);
    try {
      const res = await apiFetch(`/api/usuarios/consultores/favoritos/${id}`, {
        method: "POST",
      });
      setFavorito(Boolean(res?.guardado));
    } catch (err) {
      alert(err.message || "No se pudo guardar la empresa.");
    } finally {
      setGuardandoFav(false);
    }
  };

  const publicarComentario = async (e) => {
    e.preventDefault();
    const texto = nuevoComentario.trim();
    if (!esConsultor || !texto || enviandoComentario) return;

    setEnviandoComentario(true);
    try {
      const creado = await apiFetch(`/api/comentarios/mipyme/${id}`, {
        method: "POST",
        body: { contenido: texto },
      });

      const autorReal =
        creado?.consultor?.nombre_completo ||
        creado?.consultor?.usuario ||
        "Tú";
      const inicialesReal =
        autorReal
          .split(" ")
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() || "")
          .join("") || "TÚ";

      setComentarios((prev) => [
        {
          id: creado.id_comentario,
          autor: autorReal,
          iniciales: inicialesReal,
          tiempo: "Ahora mismo",
          texto: creado.contenido,
          likes: 0,
          liked: false,
        },
        ...prev,
      ]);
      setNuevoComentario("");
    } catch (err) {
      alert(err.message || "No se pudo publicar el comentario.");
    } finally {
      setEnviandoComentario(false);
    }
  };

  const toggleLike = async (idComentario) => {
    if (!esConsultor) return;

    setComentarios((prev) =>
      prev.map((c) =>
        c.id === idComentario
          ? {
              ...c,
              liked: !c.liked,
              likes: c.liked ? Math.max(0, c.likes - 1) : c.likes + 1,
            }
          : c,
      ),
    );

    try {
      const res = await apiFetch(`/api/comentarios/${idComentario}/like`, {
        method: "POST",
      });
      setComentarios((prev) =>
        prev.map((c) =>
          c.id === idComentario
            ? { ...c, liked: Boolean(res.liked), likes: res.likes }
            : c,
        ),
      );
    } catch (err) {
      console.error(err);
    }
  };

  const comentariosOrdenados = [...comentarios].sort((a, b) =>
    ordenComentarios === "likes"
      ? b.likes - a.likes
      : Number(b.id) - Number(a.id),
  );

  const giro =
    empresa?.existencia_fiscal?.catalogo_giro?.opcion_giro ||
    empresa?.existencia_fiscal?.[0]?.catalogo_giro?.opcion_giro ||
    "Giro no especificado";
  const tamano =
    empresa?.catalogo_tamano?.opcion_tamano_empresa || "Tamaño no registrado";

  const domOp = empresa?.domicilio_operaciones;
  const direccionTexto = domOp
    ? `${domOp.calle || ""} ${domOp.numero || ""}${
        domOp.catalogo_alcaldia_operaciones?.opcion_alcaldia
          ? `, ${domOp.catalogo_alcaldia_operaciones.opcion_alcaldia}`
          : ""
      }${domOp.codigo_postal ? `, CP ${domOp.codigo_postal}` : ""}`.trim()
    : empresa?.nombre_comercial || "";

  const consultaMaps = encodeURIComponent(
    `${empresa?.nombre_comercial || ""} ${direccionTexto}`.trim(),
  );

  const webEmpresa =
    empresa?.actividad?.pagina_web || empresa?.actividad?.[0]?.pagina_web || "";

  return (
    <RutaProtegida rolPermitido={["consultor", "admin", "administrador"]}>
      <div className={styles.pageWrapper}>
        {/* ── NAVBAR ── */}
        <header className={styles.navbar}>
          <div className={styles.navLeft}>
            <button
              className={styles.btnRegresar}
              onClick={() => {
                if (esConsultor) {
                  router.back();
                } else if (from_reporte) {
                  router.push(`/admin/reportes/${from_reporte}`);
                } else {
                  router.push("/admin");
                }
              }}
            >
              <ArrowLeft size={16} />{" "}
              {esConsultor
                ? "Volver"
                : from_reporte
                  ? `Volver al Reporte #${from_reporte}`
                  : "Panel Administrador"}
            </button>

            <div className={styles.brand}>
              <ShieldCheck size={20} color="#D4A359" />
              Work<span>Guard</span>
            </div>
          </div>

          <nav className={styles.navRight}>
            {esConsultor ? (
              <>
                <button
                  onClick={() => router.push("/consultor")}
                  className={styles.navItem}
                >
                  Explorar
                </button>
                <button
                  onClick={() => router.push("/consultor/cuenta")}
                  className={styles.navItem}
                >
                  Mi Cuenta
                </button>
              </>
            ) : (
              <span
                className={styles.navItem}
                style={{ cursor: "default", opacity: 0.85 }}
              >
                Vista de Revisión (Admin)
              </span>
            )}
          </nav>
        </header>

        {/* ── WORKSPACE ── */}
        <main className={styles.workspace}>
          {cargando && (
            <p className={styles.estadoTexto}>
              Cargando ficha de la empresa...
            </p>
          )}
          {error && <p className={styles.errorTexto}>⚠ {error}</p>}

          {!cargando && empresa && (
            <>
              {/* ── CARTA PRINCIPAL EMPRESA ── */}
              <section className={styles.cartaEmpresa}>
                <div className={styles.cajaFotos}>
                  <img
                    src={fotos[fotoIdx] || fotos[0]}
                    alt={empresa.nombre_comercial}
                    onError={(e) => {
                      e.target.src = "/img/fondo.png";
                    }}
                  />
                  <div className={styles.fotosGradient} />

                  {fotos.length > 1 && (
                    <>
                      <div className={styles.fotosControls}>
                        <button
                          className={styles.circuloBtnFotos}
                          onClick={() => cambiarFoto(-1)}
                        >
                          <ChevronLeft size={18} />
                        </button>
                        <button
                          className={styles.circuloBtnFotos}
                          onClick={() => cambiarFoto(1)}
                        >
                          <ChevronRight size={18} />
                        </button>
                      </div>

                      <div className={styles.floatingThumbs}>
                        {fotos.map((url, idx) => (
                          <div
                            key={idx}
                            className={`${styles.miniThumb} ${idx === fotoIdx ? styles.activeThumb : ""}`}
                            onClick={() => setFotoIdx(idx)}
                          >
                            <img src={url} alt={`Vista ${idx + 1}`} />
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div className={styles.cartaHeader}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                    }}
                  >
                    {empresa.logo_url && (
                      <img
                        src={empresa.logo_url}
                        alt={`Logo ${empresa.nombre_comercial}`}
                        style={{
                          width: "52px",
                          height: "52px",
                          borderRadius: "50%",
                          objectFit: "cover",
                          border: "2px solid #D4A359",
                          boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
                        }}
                      />
                    )}
                    <h2>{empresa.nombre_comercial}</h2>
                  </div>

                  <div className={styles.badgesGroup}>
                    <span
                      className={`${styles.badge} ${styles.cajaVerificado}`}
                    >
                      <ShieldCheck size={14} />{" "}
                      {empresa.estatus_verificacion === "APROBADA"
                        ? "Sello WorkGuard Activo"
                        : "Empresa Registrada"}
                    </span>
                    <span className={`${styles.badge} ${styles.cajaCategoria}`}>
                      <Briefcase size={14} /> {giro}
                    </span>
                  </div>

                  {esConsultor && (
                    <div className={styles.accionesHeader}>
                      <button
                        className={`${styles.btnFavs} ${favorito ? styles.activeFav : ""}`}
                        onClick={toggleFavorito}
                        disabled={guardandoFav}
                      >
                        <Star size={15} fill={favorito ? "#D4A359" : "none"} />
                        {favorito ? "Guardado" : "Guardar"}
                      </button>
                      <button
                        type="button"
                        className={styles.btnReportar}
                        onClick={() => {
                          const idDestino = String(empresa?.id_mipyme || id);
                          sessionStorage.setItem(
                            "reporte_mipyme_autorizado",
                            idDestino,
                          );
                          router.push({
                            pathname: "/consultor/reportar",
                            query: { id_mipyme: idDestino },
                          });
                        }}
                      >
                        <AlertTriangle size={15} /> Reportar
                      </button>
                    </div>
                  )}
                </div>

                <div className={styles.cartaCuerpo}>
                  <div className={styles.bloqueInfo}>
                    <h3>
                      <FileText size={16} /> Descripción Operativa
                    </h3>
                    <p>
                      {empresa.descripcion || "Sin descripción registrada."}
                    </p>
                    <div className={styles.metaFiscal}>
                      <span>
                        <strong>Tamaño:</strong> {tamano} (
                        {empresa.numero_trabajadores ?? 0} trabajadores)
                      </span>
                    </div>
                  </div>

                  <div className={styles.bloqueInfo}>
                    <h3>
                      <MapPin size={16} /> Ubicación Operativa
                    </h3>
                    <p>{direccionTexto || empresa.nombre_comercial}</p>
                    {consultaMaps && (
                      <a
                        href={`https://google.com/maps/search/?api=1&query=${consultaMaps}`}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.btnGoogleMaps}
                      >
                        Ver en Google Maps <ExternalLink size={14} />
                      </a>
                    )}
                  </div>

                  <div className={styles.bloqueInfo}>
                    <h3>
                      <Building2 size={16} /> Presencia Digital
                    </h3>
                    {webEmpresa ? (
                      <a
                        href={webEmpresa}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.enlaceWeb}
                      >
                        {webEmpresa} <ExternalLink size={14} />
                      </a>
                    ) : (
                      <p className={styles.textoSecundario}>
                        Sin sitio web registrado
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* ── COLUMNA DERECHA / INFERIOR: COMENTARIOS ── */}
              <section className={styles.seccionComentarios}>
                <div className={styles.comentariosHeader}>
                  <h3>
                    <MessageSquare size={18} /> Opiniones ({comentarios.length})
                  </h3>
                  <div className={styles.filtrosComentarios}>
                    <button
                      type="button"
                      className={`${styles.botonFiltro} ${ordenComentarios === "recent" ? styles.activeFiltro : ""}`}
                      onClick={() => setOrdenComentarios("recent")}
                    >
                      Recientes
                    </button>
                    <button
                      type="button"
                      className={`${styles.botonFiltro} ${ordenComentarios === "likes" ? styles.activeFiltro : ""}`}
                      onClick={() => setOrdenComentarios("likes")}
                    >
                      Más útiles
                    </button>
                  </div>
                </div>

                {esConsultor && (
                  <form
                    onSubmit={publicarComentario}
                    className={styles.formComentario}
                  >
                    <textarea
                      placeholder="Comparte tu experiencia real sobre los procesos de selección de esta empresa..."
                      value={nuevoComentario}
                      onChange={(e) => setNuevoComentario(e.target.value)}
                      disabled={enviandoComentario}
                      rows={3}
                    />
                    <button
                      type="submit"
                      disabled={enviandoComentario || !nuevoComentario.trim()}
                      className={styles.btnEnviar}
                    >
                      <Send size={15} />{" "}
                      {enviandoComentario ? "Enviando..." : "Publicar"}
                    </button>
                  </form>
                )}

                <div className={styles.listaComentarios}>
                  {comentariosOrdenados.length === 0 ? (
                    <p className={styles.sinComentarios}>
                      Aún no hay opiniones para esta empresa.
                      {esConsultor ? " ¡Sé el primero en comentar!" : ""}
                    </p>
                  ) : (
                    comentariosOrdenados.map((c) => (
                      <div key={c.id} className={styles.tarjetaComentario}>
                        <div className={styles.comentarioTop}>
                          <div className={styles.avatarAutor}>
                            {c.iniciales}
                          </div>
                          <div>
                            <span className={styles.autorComentario}>
                              {c.autor}
                            </span>
                            <span className={styles.tiempoComentario}>
                              {c.tiempo}
                            </span>
                          </div>
                        </div>
                        <p className={styles.textoComentario}>{c.texto}</p>
                        <div className={styles.comentarioActions}>
                          {esConsultor ? (
                            <button
                              type="button"
                              className={`${styles.likeBtn} ${c.liked ? styles.activeLike : ""}`}
                              onClick={() => toggleLike(c.id)}
                            >
                              <ThumbsUp size={13} /> Útil ({c.likes})
                            </button>
                          ) : (
                            <span
                              style={{ fontSize: "0.78rem", color: "#64748b" }}
                            >
                              {c.likes} votos útiles
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </RutaProtegida>
  );
}
