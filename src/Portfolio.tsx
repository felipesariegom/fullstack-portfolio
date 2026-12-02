import {
  Check,
  Code2,
  Database,
  ExternalLink,
  Github,
  Layers,
  Leaf,
  ShieldCheck,
  Terminal,
  Workflow,
} from "lucide-react";
const github = "https://github.com/felipesariegom";
export default function Portfolio() {
  return (
    <div className="portfolio">
      <nav className="portfolio-nav">
        <a className="wordmark" href="#portfolio">
          fs<span>.</span>
        </a>
        <div>
          <a href="#work">Proyectos</a>
          <a href="#approach">Cómo trabajo</a>
          <a
            className="github-link"
            href={github}
            target="_blank"
            rel="noreferrer"
          >
            <Github size={18} /> GitHub
          </a>
        </div>
      </nav>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">FELIPE SARIEGO · FULL STACK DEVELOPER</p>
            <h1>
              Del problema
              <br />
              al software
              <br />
              <em>que lo resuelve.</em>
            </h1>
            <p className="hero-description">
              Construyo aplicaciones web, APIs e integraciones. Mi experiencia
              conecta desarrollo Full Stack, gestión ambiental y soluciones en
              la nube.
            </p>
            <div className="hero-actions">
              <a className="button primary" href="#work">
                Explorar proyectos
              </a>
              <a
                className="button outline"
                href={github}
                target="_blank"
                rel="noreferrer"
              >
                <Github size={18} /> Ver GitHub
              </a>
            </div>
            <div className="stack-line">
              <span>React & TypeScript</span>
              <span>Python & Django</span>
              <span>Azure & Docker</span>
            </div>
          </div>
          <div
            className="hero-visual"
            aria-label="Vista conceptual de EkoTrack"
          >
            <div className="visual-top">
              <span>
                <Leaf size={18} /> EkoTrack
              </span>
              <span className="mini-pill">Vista del proyecto</span>
            </div>
            <div className="visual-body">
              <div className="visual-title">
                Todo compromiso,
                <br />
                <strong>bajo seguimiento.</strong>
              </div>
              <div className="visual-stat">
                <span>Compromisos de muestra</span>
                <strong>
                  08<small> / 3 proyectos</small>
                </strong>
              </div>
              <div className="visual-chart" aria-hidden="true">
                {[35, 55, 44, 72, 63, 88, 76, 95, 84, 100, 93, 112].map(
                  (v, i) => (
                    <i key={i} style={{ height: v }} />
                  ),
                )}
              </div>
              <div className="visual-task">
                <span className="visual-check">
                  <Check size={15} />
                </span>
                <div>
                  <strong>Gestión de residuos</strong>
                  <small>Evidencia registrada</small>
                </div>
                <span className="badge completed">Completado</span>
              </div>
            </div>
            <div className="visual-footer">
              <Database size={15} /> API REST <span />
              <Workflow size={15} /> Flujo trazable <span />
              <ShieldCheck size={15} /> Permisos
            </div>
            <div className="floating-terminal">
              <Terminal size={16} />
              <code>idea → código → entrega</code>
            </div>
          </div>
        </section>
        <section id="work" className="work">
          <div className="section-intro">
            <div>
              <p className="eyebrow">PROYECTOS SELECCIONADOS</p>
              <h2>
                Problemas reales.
                <br />
                Soluciones explorables.
              </h2>
            </div>
            <p>
              Dos aplicaciones de portafolio con demos interactivas. Explora sus
              flujos y revisa las decisiones detrás del código.
            </p>
          </div>
          <a className="project-feature" href="#ekotrack">
            <div className="project-icon green">
              <Leaf size={33} />
            </div>
            <div>
              <p className="eyebrow">GESTIÓN AMBIENTAL</p>
              <h3>EkoTrack</h3>
              <p>
                Proyectos, responsables y evidencias en un solo lugar. Del
                compromiso pendiente al cumplimiento documentado.
              </p>
              <div className="tags">
                <span>Django REST</span>
                <span>React</span>
                <span>PostgreSQL</span>
              </div>
            </div>
            <div className="project-action">
              Explorar demo
              <ExternalLink size={20} />
            </div>
          </a>
          <a className="project-feature" href="#webhooklab">
            <div className="project-icon blue">
              <Workflow size={33} />
            </div>
            <div>
              <p className="eyebrow">INTEGRACIONES & EVENTOS</p>
              <h3>WebhookLab</h3>
              <p>
                Recibe eventos, inspecciona intentos y observa cómo se recupera
                una integración cuando el proveedor falla.
              </p>
              <div className="tags">
                <span>Celery & Redis</span>
                <span>HMAC</span>
                <span>Idempotencia</span>
              </div>
            </div>
            <div className="project-action">
              Explorar demo
              <ExternalLink size={20} />
            </div>
          </a>
        </section>
        <section id="approach" className="approach">
          <div>
            <p className="eyebrow">DE PRINCIPIO A FIN</p>
            <h2>
              El código es parte
              <br />
              de la solución.
            </h2>
            <p>
              Diseñar el flujo, modelar los datos y comprobar los límites
              importa tanto como construir la interfaz.
            </p>
          </div>
          <div className="principles">
            <article>
              <Layers />
              <div>
                <h3>Arquitectura comprensible</h3>
                <p>
                  Módulos de dominio, contratos de API y decisiones
                  documentadas.
                </p>
              </div>
            </article>
            <article>
              <ShieldCheck />
              <div>
                <h3>Comportamiento verificable</h3>
                <p>
                  Pruebas de permisos, duplicados, firmas y recuperación ante
                  fallos.
                </p>
              </div>
            </article>
            <article>
              <Workflow />
              <div>
                <h3>Entrega reproducible</h3>
                <p>
                  Contenedores y workflows para validar cambios y publicar
                  versiones.
                </p>
              </div>
            </article>
          </div>
        </section>
        <section className="contact">
          <p className="eyebrow">SIGAMOS CONVERSANDO</p>
          <h2>¿Un desafío que resolver?</h2>
          <a
            className="button primary"
            href={github}
            target="_blank"
            rel="noreferrer"
          >
            <Github size={19} /> Encuéntrame en GitHub
          </a>
        </section>
      </main>
      <footer>
        <span>Felipe Sariego · Software & Cloud</span>
        <span>Chile / Portafolio de proyectos</span>
      </footer>
    </div>
  );
}
