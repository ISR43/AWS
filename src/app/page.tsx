"use client";

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock3,
  Flame,
  Leaf,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  Trophy,
  X,
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { categories, Challenge, starterChallenges } from "@/lib/challenges";
import { supabase } from "@/lib/supabase";

type Tab = "inicio" | "retos" | "clasificacion";
type AuthMode = "login" | "signup";
type Profile = { id: string; name: string; points: number; avatar: string };
type Leader = { id: string; name: string; points: number; avatar: string };

const demoLeaders: Leader[] = [
  { id: "luna", name: "Luna Martínez", points: 840, avatar: "LM" },
  { id: "diego", name: "Diego Rojas", points: 720, avatar: "DR" },
  { id: "ines", name: "Inés Castillo", points: 590, avatar: "IC" },
  { id: "alex", name: "Alex Rivera", points: 320, avatar: "AR" },
  { id: "mateo", name: "Mateo Cruz", points: 280, avatar: "MC" },
];

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("inicio");
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [challenges, setChallenges] = useState<Challenge[]>(starterChallenges);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [leaders, setLeaders] = useState<Leader[]>(demoLeaders);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("signup");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busyChallenge, setBusyChallenge] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadRemoteData = useCallback(async (userId: string) => {
    if (!supabase) return;

    const [{ data: profileData }, { data: completedData }, { data: leaderData }, { data: challengeData }] =
      await Promise.all([
        supabase.from("profiles").select("id, display_name, points").eq("id", userId).maybeSingle(),
        supabase.from("user_challenges").select("challenge_id").eq("user_id", userId),
        supabase.from("profiles").select("id, display_name, points").order("points", { ascending: false }).limit(5),
        supabase.from("challenges").select("*").eq("active", true).order("points", { ascending: true }),
      ]);

    if (profileData) {
      const name = profileData.display_name || "Amiga Verde";
      setProfile({ id: profileData.id, name, points: profileData.points ?? 0, avatar: initials(name) });
    }
    if (completedData) setCompletedIds(completedData.map((item) => item.challenge_id));
    if (leaderData?.length) {
      setLeaders(
        leaderData.map((item) => ({
          id: item.id,
          name: item.display_name || "Amiga Verde",
          points: item.points ?? 0,
          avatar: initials(item.display_name || "AV"),
        })),
      );
    }
    if (challengeData?.length) setChallenges(challengeData as Challenge[]);
  }, []);

  useEffect(() => {
    if (!supabase) {
      const storedProfile = window.localStorage.getItem("reto-verde-profile");
      const storedCompleted = window.localStorage.getItem("reto-verde-completed");
      if (storedProfile) setProfile(JSON.parse(storedProfile) as Profile);
      if (storedCompleted) setCompletedIds(JSON.parse(storedCompleted) as string[]);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted && data.session?.user) void loadRemoteData(data.session.user.id);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        void loadRemoteData(session.user.id);
      } else {
        setProfile(null);
        setCompletedIds([]);
      }
    });
    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadRemoteData]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const filteredChallenges = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es");
    return challenges.filter((challenge) => {
      const matchesCategory = selectedCategory === "Todos" || challenge.category === selectedCategory;
      const matchesQuery =
        !query ||
        challenge.title.toLocaleLowerCase("es").includes(query) ||
        challenge.description.toLocaleLowerCase("es").includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [challenges, search, selectedCategory]);

  const visibleLeaders = useMemo(() => {
    if (profile && !leaders.some((leader) => leader.id === profile.id)) {
      return [...leaders, { id: profile.id, name: profile.name, points: profile.points, avatar: profile.avatar }]
        .sort((a, b) => b.points - a.points)
        .slice(0, 5);
    }
    return leaders;
  }, [leaders, profile]);

  const openAuth = (mode: AuthMode = "signup") => {
    setAuthMode(mode);
    setAuthError("");
    setAuthNotice("");
    setAuthOpen(true);
  };

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError("");
    setAuthNotice("");

    if (!supabase) {
      if (authMode === "login" && !window.localStorage.getItem("reto-verde-profile")) {
        setAuthError("Aún no hay una cuenta demo. Crea una para empezar.");
        setAuthBusy(false);
        return;
      }
      const name = fullName.trim() || email.split("@")[0] || "Alex Rivera";
      const demoProfile: Profile = {
        id: "demo-user",
        name,
        points: Number(window.localStorage.getItem("reto-verde-points") ?? 0),
        avatar: initials(name),
      };
      window.localStorage.setItem("reto-verde-profile", JSON.stringify(demoProfile));
      setProfile(demoProfile);
      setAuthOpen(false);
      setToast("¡Tu espacio verde está listo!");
      setAuthBusy(false);
      return;
    }

    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName.trim() } },
        });
        if (error) throw error;
        if (data.session?.user) {
          await loadRemoteData(data.session.user.id);
          setAuthOpen(false);
          setToast("¡Bienvenida a Reto Verde!");
        } else {
          setAuthNotice("Te enviamos un enlace de confirmación. Revisa tu correo para activar tu cuenta.");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.user) await loadRemoteData(data.user.id);
        setAuthOpen(false);
        setToast("¡Qué bueno tenerte de vuelta!");
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "No se pudo completar el acceso. Inténtalo de nuevo.");
    } finally {
      setAuthBusy(false);
    }
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    } else {
      window.localStorage.removeItem("reto-verde-profile");
      setProfile(null);
    }
    setToast("Sesión cerrada. ¡Hasta pronto!");
  };

  const completeChallenge = async (challenge: Challenge) => {
    if (!profile) {
      openAuth();
      return;
    }
    if (completedIds.includes(challenge.id)) return;

    setBusyChallenge(challenge.id);
    try {
      if (supabase && profile.id !== "demo-user") {
        const { error } = await supabase.rpc("complete_challenge", { p_challenge_id: challenge.id });
        if (error) throw error;
        await loadRemoteData(profile.id);
      } else {
        const nextCompleted = [...completedIds, challenge.id];
        const nextProfile = { ...profile, points: profile.points + challenge.points };
        setCompletedIds(nextCompleted);
        setProfile(nextProfile);
        setLeaders((current) => {
          const withoutCurrent = current.filter((leader) => leader.id !== nextProfile.id);
          return [...withoutCurrent, { ...nextProfile }].sort((a, b) => b.points - a.points).slice(0, 5);
        });
        window.localStorage.setItem("reto-verde-completed", JSON.stringify(nextCompleted));
        window.localStorage.setItem("reto-verde-points", String(nextProfile.points));
        window.localStorage.setItem("reto-verde-profile", JSON.stringify(nextProfile));
      }
      setToast(`¡Reto completado! +${challenge.points} puntos 🌿`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "No se pudo guardar el reto.");
    } finally {
      setBusyChallenge(null);
    }
  };

  const navTo = (tab: Tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (tab === "retos") window.setTimeout(() => document.getElementById("retos")?.scrollIntoView({ behavior: "smooth" }), 0);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const completedCount = completedIds.length;
  const featuredChallenge = challenges.find((challenge) => !completedIds.includes(challenge.id)) ?? challenges[0];

  return (
    <main className="site-shell">
      <header className="topbar">
        <a className="brand" href="#inicio" onClick={() => navTo("inicio")} aria-label="Reto Verde, inicio">
          <span className="brand-mark"><Sprout size={21} strokeWidth={2.4} /></span>
          <span>reto<span className="brand-light">verde</span></span>
        </a>

        <nav className={`main-nav ${mobileMenuOpen ? "is-open" : ""}`} aria-label="Navegación principal">
          <button className={activeTab === "inicio" ? "nav-link active" : "nav-link"} onClick={() => navTo("inicio")}>Inicio</button>
          <button className={activeTab === "retos" ? "nav-link active" : "nav-link"} onClick={() => navTo("retos")}>Explorar retos</button>
          <button className={activeTab === "clasificacion" ? "nav-link active" : "nav-link"} onClick={() => navTo("clasificacion")}>Clasificación</button>
        </nav>

        <div className="topbar-actions">
          {profile ? (
            <div className="profile-menu-wrap">
              <button className="profile-trigger" onClick={() => setMobileMenuOpen((open) => !open)} aria-label="Abrir menú de usuario">
                <span className="avatar avatar-small">{profile.avatar}</span>
                <span className="profile-trigger-name">{profile.name.split(" ")[0]}</span>
                <ChevronDown size={15} />
              </button>
              {mobileMenuOpen && <button className="dropdown-signout" onClick={signOut}><LogOut size={15} /> Cerrar sesión</button>}
            </div>
          ) : (
            <>
              <button className="login-link" onClick={() => openAuth("login")}>Iniciar sesión</button>
              <button className="button button-dark button-small" onClick={() => openAuth("signup")}>Únete gratis <ArrowRight size={15} /></button>
            </>
          )}
          <button className="mobile-menu-button" aria-label="Abrir navegación" onClick={() => setMobileMenuOpen((open) => !open)}>
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      {activeTab === "clasificacion" ? (
        <section className="leaderboard-page page-container" id="inicio">
          <div className="eyebrow"><Trophy size={15} /> GENTE QUE INSPIRA</div>
          <h1>El cambio se contagia<span>.</span></h1>
          <p className="page-intro">Cada pequeño gesto suma. Mira lo que nuestra comunidad está consiguiendo esta semana.</p>
          <Leaderboard leaders={visibleLeaders} profileId={profile?.id} />
          <button className="button button-dark" onClick={() => (profile ? navTo("retos") : openAuth())}>
            {profile ? "Sumar puntos" : "Únete a la comunidad"} <ArrowRight size={16} />
          </button>
        </section>
      ) : (
        <>
          <section className="hero page-container" id="inicio">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-dot" /> UN CAMBIO A LA VEZ</div>
              <h1>Pequeños gestos.<br /><span>Un planeta más feliz.</span></h1>
              <p>Haz que tus hábitos cotidianos cuenten. Elige un reto sencillo, suma puntos y descubre cuánto bien puedes hacer.</p>
              <div className="hero-actions">
                <button className="button button-dark" onClick={() => navTo("retos")}>Descubrir retos <ArrowRight size={16} /></button>
                <button className="text-button" onClick={() => navTo("clasificacion")}><span className="tiny-avatars"><i>LM</i><i>DR</i><i>IC</i></span> Únete a 2.4k personas</button>
              </div>
              <div className="hero-footnote"><ShieldCheck size={15} /> Sin presión. Cada paso cuenta.</div>
            </div>

            <div className="hero-art" aria-label="Ilustración de una planta creciendo en un jarrón">
              <div className="sun-shape" />
              <div className="art-orbit orbit-one" />
              <div className="art-orbit orbit-two" />
              <div className="art-label label-top"><span className="label-icon"><Leaf size={16} /></span><span><b>+8.4 kg</b><small>CO₂ evitado</small></span><ArrowUpRight size={15} className="label-arrow" /></div>
              <div className="plant-pot"><div className="plant-stem stem-main" /><div className="plant-stem stem-left" /><div className="plant-stem stem-right" /><span className="plant-leaf leaf-one" /><span className="plant-leaf leaf-two" /><span className="plant-leaf leaf-three" /><span className="plant-leaf leaf-four" /><span className="plant-leaf leaf-five" /><div className="pot-rim" /><div className="pot-body"><span /></div></div>
              <div className="art-label label-bottom"><span className="spark-bubble"><Sparkles size={17} /></span><span><b>Tu impacto</b><small>Empieza hoy</small></span></div>
              <span className="art-spark spark-a">✳</span><span className="art-spark spark-b">✳</span><span className="art-dot dot-a" /><span className="art-dot dot-b" />
            </div>
          </section>

          <section className="impact-strip page-container" aria-label="Impacto de la comunidad">
            <div className="impact-intro"><span className="impact-symbol"><Sprout size={20} /></span><span>Una forma sencilla<br /><b>de empezar con impacto</b></span></div>
            <div className="impact-stat"><strong>{challenges.length}</strong><span>retos para empezar</span></div>
            <div className="impact-stat"><strong>5 áreas</strong><span>para explorar</span></div>
            <div className="impact-stat"><strong>1 paso</strong><span>cada día cuenta</span></div>
            <span className="impact-decor">✳</span>
          </section>

          <section className="main-content page-container" id="retos">
            <div className="section-heading">
              <div>
                <div className="eyebrow eyebrow-muted"><span className="eyebrow-dot" /> PASITOS QUE SUMAN</div>
                <h2>{activeTab === "retos" ? "Encuentra tu próximo reto" : "Un buen lugar para empezar"}<span>.</span></h2>
                <p>Ideas sencillas, impacto real. Elige la que va contigo.</p>
              </div>
              <button className="view-all-button" onClick={() => setActiveTab("retos")}>Ver todos los retos <ArrowRight size={15} /></button>
            </div>

            {profile && (
              <div className="welcome-strip">
                <div className="welcome-greeting"><span className="hello-icon">☀</span><span><b>¡Qué bueno verte, {profile.name.split(" ")[0]}!</b><small>Un pequeño paso hoy hace un mundo de diferencia.</small></span></div>
                <div className="welcome-stats"><span><Flame size={15} /> {completedCount > 0 ? `${completedCount} ${completedCount === 1 ? "reto" : "retos"} completados` : "Tu primer reto te espera"}</span><span><Award size={15} /> {profile.points} pts</span></div>
              </div>
            )}

            <div className="content-layout">
              <div className="challenges-column">
                <div className="challenge-tools">
                  <div className="category-list" role="group" aria-label="Filtrar por categoría">
                    {categories.map((category) => (
                      <button key={category} className={`category-chip ${selectedCategory === category ? "selected" : ""}`} onClick={() => setSelectedCategory(category)}>{category}</button>
                    ))}
                  </div>
                  <label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar un reto" aria-label="Buscar un reto" />{search && <button aria-label="Limpiar búsqueda" onClick={() => setSearch("")}><X size={14} /></button>}</label>
                </div>

                <div className="challenge-grid">
                  {filteredChallenges.map((challenge, index) => (
                    <ChallengeCard
                      key={challenge.id}
                      challenge={challenge}
                      completed={completedIds.includes(challenge.id)}
                      busy={busyChallenge === challenge.id}
                      index={index}
                      onComplete={() => void completeChallenge(challenge)}
                    />
                  ))}
                  {filteredChallenges.length === 0 && <div className="empty-state"><Search size={22} /><b>No encontramos retos</b><span>Prueba con otra palabra o categoría.</span></div>}
                </div>
              </div>

              <aside className="sidebar">
                <div className="weekly-card">
                  <div className="weekly-topline"><span>TU SEMANA</span><span className="weekly-spark"><Sparkles size={16} /></span></div>
                  <h3>Todo gran cambio<br />empieza pequeño.</h3>
                  <p>Completa 3 retos esta semana y celebra cada avance.</p>
                  <div className="weekly-progress"><span style={{ width: `${Math.min((completedCount / 3) * 100, 100)}%` }} /></div>
                  <div className="progress-caption"><span>{Math.min(completedCount, 3)} de 3 retos</span><b>{completedCount >= 3 ? "¡Meta lograda!" : `${3 - Math.min(completedCount, 3)} por delante`}</b></div>
                  <div className="week-days"><span className={completedCount > 0 ? "day done" : "day"}>L</span><span className={completedCount > 1 ? "day done" : "day"}>M</span><span className={completedCount > 2 ? "day done" : "day today"}>X</span><span className="day">J</span><span className="day">V</span><span className="day">S</span><span className="day">D</span></div>
                </div>

                <div className="leader-card">
                  <div className="card-heading"><span><Trophy size={16} /> Esta semana</span><button aria-label="Ver clasificación completa" onClick={() => navTo("clasificacion")}><ArrowUpRight size={16} /></button></div>
                  <div className="mini-leaders">
                    {visibleLeaders.slice(0, 3).map((leader, index) => (
                      <div className="mini-leader" key={leader.id}><span className={`rank-number rank-${index + 1}`}>{String(index + 1).padStart(2, "0")}</span><span className={`avatar avatar-${index + 1}`}>{leader.avatar}</span><span className="mini-leader-name">{leader.name.split(" ")[0]}</span><b>{leader.points}<small> pts</small></b></div>
                    ))}
                  </div>
                  <button className="leader-link" onClick={() => navTo("clasificacion")}>Ver clasificación <ArrowRight size={14} /></button>
                </div>

                <div className="kindness-note"><span className="kindness-flower">✿</span><span>Un recordatorio amable</span><p>No hace falta hacerlo todo. Solo algo, un poquito mejor que ayer.</p></div>
              </aside>
            </div>

            <section className="featured-cta">
              <div className="cta-illustration"><span className="cta-sun" /><span className="cta-leaf leaf-a" /><span className="cta-leaf leaf-b" /><span className="cta-leaf leaf-c" /><span className="cta-ground" /></div>
              <div className="cta-copy"><div className="eyebrow eyebrow-light"><Sparkles size={14} /> TU PRÓXIMO PEQUEÑO GRAN PASO</div><h2>{featuredChallenge ? featuredChallenge.title : "Ya hiciste mucho"}</h2><p>{featuredChallenge ? featuredChallenge.description : "Vuelve pronto para descubrir nuevos retos."}</p></div>
              <button className="button button-lime" onClick={() => featuredChallenge && void completeChallenge(featuredChallenge)} disabled={!featuredChallenge || busyChallenge === featuredChallenge.id || (!!featuredChallenge && completedIds.includes(featuredChallenge.id))}>
                {featuredChallenge && completedIds.includes(featuredChallenge.id) ? "Completado" : "Lo hago"} <ArrowRight size={16} />
              </button>
            </section>
          </section>
        </>
      )}

      <footer className="footer page-container"><a className="brand brand-footer" href="#inicio" onClick={() => navTo("inicio")}><span className="brand-mark"><Sprout size={18} /></span><span>reto<span className="brand-light">verde</span></span></a><span>Más amable con el planeta, un día a la vez.</span><div><a href="mailto:hola@retoverde.app">Hablemos</a><span>© 2025 Reto Verde</span></div></footer>

      {toast && <div className="toast" role="status"><CheckCircle2 size={18} /> {toast}</div>}

      {authOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setAuthOpen(false)}>
          <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <button className="modal-close" aria-label="Cerrar" onClick={() => setAuthOpen(false)}><X size={19} /></button>
            <div className="auth-mark"><Sprout size={22} /></div>
            <div className="eyebrow eyebrow-muted">UN PASITO PARA EMPEZAR</div>
            <h2 id="auth-title">{authMode === "signup" ? "Hagamos equipo." : "Qué gusto verte."}</h2>
            <p>{authMode === "signup" ? "Crea tu espacio y empieza a sumar pequeños cambios." : "Entra a tu cuenta y sigue donde lo dejaste."}</p>
            <form onSubmit={(event) => void handleAuth(event)}>
              {authMode === "signup" && <label className="form-label">Tu nombre<input required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="¿Cómo te llamas?" autoComplete="name" /></label>}
              <label className="form-label">Correo electrónico<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="tu@correo.com" autoComplete="email" /></label>
              <label className="form-label">Contraseña<input required type="password" minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo 6 caracteres" autoComplete={authMode === "signup" ? "new-password" : "current-password"} /></label>
              {authError && <div className="form-message error-message">{authError}</div>}
              {authNotice && <div className="form-message success-message"><CheckCircle2 size={16} />{authNotice}</div>}
              {!supabase && <div className="demo-note"><CircleHelp size={15} /><span>Modo de prueba: tu progreso se guarda en este navegador. Conecta Supabase para habilitar cuentas reales.</span></div>}
              <button className="button button-dark auth-submit" disabled={authBusy}>{authBusy ? "Un momento…" : authMode === "signup" ? "Crear mi cuenta" : "Iniciar sesión"}<ArrowRight size={16} /></button>
            </form>
            <div className="auth-switch">{authMode === "signup" ? "¿Ya tienes cuenta?" : "¿Primera vez por aquí?"}<button onClick={() => { setAuthMode(authMode === "signup" ? "login" : "signup"); setAuthError(""); setAuthNotice(""); }}>{authMode === "signup" ? "Inicia sesión" : "Crea una cuenta"}</button></div>
          </section>
        </div>
      )}
    </main>
  );
}

function ChallengeCard({ challenge, completed, busy, index, onComplete }: { challenge: Challenge; completed: boolean; busy: boolean; index: number; onComplete: () => void }) {
  const colors = ["mint", "peach", "lavender", "yellow", "sky", "sage"];
  return (
    <article className={`challenge-card ${index === 0 ? "challenge-feature" : ""}`}>
      <div className={`challenge-art ${colors[index % colors.length]}`}><span className="challenge-emoji">{challenge.icon}</span><span className="challenge-sunburst">✳</span><span className="challenge-art-leaf">⌁</span></div>
      <div className="challenge-info">
        <div className="challenge-meta"><span>{challenge.category}</span><span className="challenge-duration"><Clock3 size={12} /> {challenge.duration}</span></div>
        <h3>{challenge.title}</h3>
        <p>{challenge.description}</p>
        <div className="challenge-impact"><Leaf size={13} /><span>{challenge.impact}</span></div>
        <div className="challenge-bottom"><span className="points-pill"><Sparkles size={13} /> +{challenge.points} pts</span><button className={`complete-button ${completed ? "is-complete" : ""}`} onClick={onComplete} disabled={completed || busy} aria-label={completed ? `${challenge.title} completado` : `Completar ${challenge.title}`}>{completed ? <Check size={17} /> : busy ? <span className="mini-spinner" /> : <Plus size={17} />}</button></div>
      </div>
    </article>
  );
}

function Leaderboard({ leaders, profileId }: { leaders: Leader[]; profileId?: string }) {
  return (
    <div className="full-leaderboard">
      <div className="leaderboard-header"><span>POSICIÓN</span><span>PERSONA</span><span>PUNTOS</span></div>
      {leaders.map((leader, index) => (
        <div className={`leaderboard-row ${leader.id === profileId ? "current-user" : ""}`} key={leader.id}>
          <span className={`leaderboard-rank ${index < 3 ? `podium-${index + 1}` : ""}`}>{index === 0 ? "✦" : String(index + 1).padStart(2, "0")}</span>
          <span className="leaderboard-person"><span className={`avatar avatar-${index + 1}`}>{leader.avatar}</span><span><b>{leader.name}{leader.id === profileId ? " (tú)" : ""}</b><small>Comunidad Reto Verde</small></span></span>
          <b className="leaderboard-points">{leader.points} <small>pts</small></b>
        </div>
      ))}
      <div className="leaderboard-footnote"><ArrowDownRight size={15} /> La clasificación se actualiza con cada reto completado.</div>
    </div>
  );
}
