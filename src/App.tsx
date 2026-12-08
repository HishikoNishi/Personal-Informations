import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "./Icons";
import { tabs, type LocalizedText, type ProfileCell, type TabId } from "./data/profile";
import { content, named, t, type Language } from "./i18n";
import { ageFromBirthDate, formatBirthDate } from "./date";
import { bundledView, publicToView, type AdminContent, type ViewProfile } from "./content";
import { ProfileEditor } from "./Editor";
import { MAX_IMAGE_BYTES, type SectionKey } from "../worker/model";
import { filterPublic } from "../worker/public-filter";

declare global {
  interface Window {
    profileLogin?: (username: string, password: string) => Promise<void>;
  }
}

const HideEmptyContext = createContext(false);
const LanguageContext = createContext<Language>("vi");
const ProfileContext = createContext<ViewProfile>(bundledView());
const ImageErrorContext = createContext<(url: string) => void>(() => undefined);
const text = (value: LocalizedText | undefined, language: Language) => content(value, language);
const visibleTabs = tabs.filter((tab) => tab.id !== "suc-khoe");
const visibleTabIndex = (id: TabId) => visibleTabs.findIndex((tab) => tab.id === id);
const fieldIcons: Record<string, IconName> = {
  "Biệt danh": "spark", Nickname: "spark", "Họ và tên": "person", "Full name": "person",
  Tuổi: "leaf", Age: "leaf", "Nơi ở": "pin", Location: "pin", "Học vấn": "code", Education: "code",
  "Ngôn ngữ": "chat", Languages: "chat", Frontend: "overview", Backend: "code",
  "Dữ liệu và triển khai": "projects", "Data and deployment": "projects", "Công cụ code": "edit", "Coding tools": "edit",
  "Sáng tạo": "spark", Creative: "spark", "Điểm mạnh": "spark", Strengths: "spark", "Điểm yếu": "leaf", Weaknesses: "leaf",
  "Ba từ mô tả mình": "person", "Three words that describe me": "person", Thích: "heart", Likes: "heart",
  "Không thích": "eye-off", Dislikes: "eye-off", "Một ngày của mình": "sun", "A day in my life": "sun",
  "Thói quen": "leaf", Habits: "leaf", "Đang theo đuổi": "arrow", "What I'm working toward": "arrow",
  "Ăn mặc": "style", Clothing: "style", "Thẩm mỹ": "camera", Aesthetics: "camera",
  "Cách giao tiếp": "chat", "Communication style": "chat", "Điều nên biết khi chơi với mình": "person",
  "Things to know about being friends with me": "person", "Điều nên biết": "heart", "Things to know": "heart",
  "Ghi chú": "edit", Notes: "edit",
};

function PlaceholderTag({ children }: { children?: ReactNode }) {
  const language = useContext(LanguageContext);
  const placeholder = children ?? t(language, "placeholder");
  return <span className="placeholder-tag"><span />{placeholder}</span>;
}

function Chip({ children, variant = "default" }: { children: ReactNode; variant?: "default" | "accent" }) {
  return <span className={`chip chip-${variant}`}>{children}</span>;
}

function InfoCell({ label, children, wide = false, number }: { label: string; children?: ReactNode; wide?: boolean; number?: string }) {
  const hideEmpty = useContext(HideEmptyContext);
  const language = useContext(LanguageContext);
  const icon = fieldIcons[label];
  if (!children && hideEmpty) return null;
  return <div className={`info-cell${wide ? " info-cell-wide" : ""}`} data-empty={!children}>
    <div className="cell-label"><span className="cell-label-name">{icon && <Icon name={icon} size={13} />}{label}</span>{number && <span className="cell-number">{number}</span>}</div>
    <div className="cell-value">{children || <PlaceholderTag />}</div>
    {!children && label === (language === "vi" ? "Tuổi" : "Age") && <p className="empty-cell-hint">{language === "vi" ? "Một con số, một chặng đường." : "A number, a chapter of life."}</p>}
  </div>;
}

function EmptyState() {
  const language = useContext(LanguageContext);
  return <div className="empty-state"><span className="empty-icon"><Icon name="leaf" size={25} /></span><h3>{t(language, "emptyTitle")}</h3><p>{t(language, "emptyBody")}<br />{t(language, "emptyHelp")}</p></div>;
}

function ThemeToggle({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  const language = useContext(LanguageContext);
  const label = t(language, dark ? "themeLight" : "themeDark");
  return <button className="theme-toggle icon-button" onClick={onToggle} aria-label={label} aria-pressed={dark} title={label}><Icon name={dark ? "sun" : "moon"} size={17} /></button>;
}

function PhotoFrame() {
  const language = useContext(LanguageContext);
  const viewProfile = useContext(ProfileContext);
  const reportImageFailure = useContext(ImageErrorContext);
  const [failed, setFailed] = useState(false);
  const photo = viewProfile.photo;
  useEffect(() => setFailed(false), [photo]);
  return <div className="avatar-wrap"><div className="photo-frame" aria-label={language === "vi" ? "Ảnh đại diện" : "Profile photo"}>
    {photo && !failed ? <img src={photo} alt={language === "vi" ? "Ảnh đại diện" : "Profile photo"} onError={() => { setFailed(true); reportImageFailure(photo); }} /> : <span className="monogram">{viewProfile.monogram}</span>}
  </div></div>;
}

function GalleryPhoto({ image, onOpen }: { image: ViewProfile["images"][number]; onOpen: () => void }) {
  const language = useContext(LanguageContext);
  const reportImageFailure = useContext(ImageErrorContext);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [image.url]);
  const caption = text(image.caption, language);
  return <button type="button" className="gallery-photo" onClick={onOpen} disabled={failed} aria-label={language === "vi" ? "Mở ảnh để xem lớn" : "Open photo to view larger"}>
    {failed ? <span className="gallery-image-failure"><Icon name="camera" size={22} /><span>{language === "vi" ? "Không tải được ảnh" : "Image could not be loaded"}</span></span> : <img src={image.url} alt={caption || (language === "vi" ? "Ảnh trong thư viện" : "Gallery photo")} onError={() => { setFailed(true); reportImageFailure(image.url); }} />}
  </button>;
}

function isUrl(value: string) {
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; }
}

function ContactRow({ contact }: { contact: ViewProfile["contacts"][number] }) {
  const language = useContext(LanguageContext);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const value = contact.value.trim();
  const href = contact.url || (isUrl(value) ? value : "");
  async function copy() {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true); setError(false);
      window.setTimeout(() => setCopied(false), 2500);
    } catch { setError(true); }
  }
  return <div className={`contact-row${copied ? " copied" : ""}`}>
    <div className="contact-main">
      <span className="contact-icon">{contact.mark || <Icon name={contact.icon} size={20} />}</span>
      <span className="contact-text"><span className="cell-label">{text(contact.label, language)}</span><span className="contact-handle">
        {value ? (href ? <a href={href} target="_blank" rel="noreferrer">{value}</a> : value) : <PlaceholderTag />}
      </span></span>
    </div>
    <button className="copy-button icon-button" onClick={copy} disabled={!value} aria-label={named(t(language, copied ? "copiedLabel" : "copyLabel"), text(contact.label, language))} title={value ? t(language, "copy") : t(language, "noCopy")}><Icon name={copied ? "check" : "copy"} size={16} /></button>
    <span className="copy-feedback" role="status">{copied ? t(language, "copied") : error ? t(language, "copyError") : ""}</span>
  </div>;
}

function CellGrid({ cells, numbered = true, health = false }: { cells: readonly ProfileCell[]; numbered?: boolean; health?: boolean }) {
  const language = useContext(LanguageContext);
  const hideEmpty = useContext(HideEmptyContext);
  if (hideEmpty && cells.every((cell) => {
    const isAgeCell = cell.label.vi === "Tuổi" || cell.label.en === "Age";
    const hasValue = Array.isArray(cell.value) ? cell.value.some((value) => text(value, language)) : text(cell.value, language);
    return isAgeCell ? !cell.dateOfBirth : !hasValue;
  })) return <EmptyState />;
  return <div className={`info-grid${health ? " health-grid" : ""}`}>
    {cells.map((cell, i) => {
      const isAgeCell = cell.label.vi === "Tuổi" || cell.label.en === "Age";
      const age = isAgeCell && cell.dateOfBirth ? ageFromBirthDate(cell.dateOfBirth) : null;
      const birthDate = isAgeCell && cell.dateOfBirth ? formatBirthDate(cell.dateOfBirth, language) : "";
      return <InfoCell key={text(cell.label, language)} label={text(cell.label, language)} number={numbered ? `0${i + 1}` : undefined}>
        {isAgeCell ? age !== null ? <>{language === "vi" ? `${age} tuổi` : `${age} years old`}{birthDate && <span className="birth-date-inline">· {language === "vi" ? "Ngày sinh" : "Date of birth"}: {birthDate}</span>}</> : null : Array.isArray(cell.value) ? <div className="chips profile-cell-values">{cell.value.filter((value) => text(value, language)).map((value, valueIndex) => <Chip key={`${text(cell.label, language)}-${valueIndex}`}>{text(value, language)}</Chip>)}</div> : cell.value && text(cell.value, language)}
      </InfoCell>;
    })}
  </div>;
}

function ProjectCard({ project, index }: { project: ViewProfile["projects"][number]; index: number }) {
  const language = useContext(LanguageContext);
  return <article className="project-card"><div className={`project-strip project-strip-${project.style}`}><div className={`project-art project-art-${project.style}`} aria-hidden="true">{project.style === "sage" ? <><span className="orbit orbit-one" /><span className="orbit orbit-two" /><span className="orbit-core" /></> : project.style === "music" ? <div className="sound-wave">{[18, 35, 25, 48, 36, 58, 29, 45, 20, 33, 15].map((height, i) => <i key={i} style={{ height }} />)}</div> : <><span className="clinic-cross">+</span><span className="clinic-line" /><span className="clinic-line second" /></>}</div><span className="project-symbol"><Icon name={project.icon} size={25} /></span><span className="project-index">0{index + 1}</span></div>
    <div className="project-body"><span className="project-type-label"><Icon name={project.type.vi.toLowerCase().includes("nhạc") || project.type.en?.toLowerCase() === "music" ? "music" : "code"} size={12} />{text(project.type, language)}</span><span className="eyebrow project-category">{text(project.category, language)}</span><h3>{text(project.name, language)}</h3><p>{text(project.description, language) || <PlaceholderTag />}</p>
      <div className="chips">{project.tags.map((tag) => <Chip key={text(tag, language)}>{text(tag, language)}</Chip>)}</div>
      {project.repoUrl && <a className="project-link" href={project.repoUrl} target="_blank" rel="noreferrer"><Icon name="github" size={15} />{t(language, "viewGithub")}<Icon name="external" size={12} /></a>}
      {project.liveUrl && <a className="project-link" href={project.liveUrl} target="_blank" rel="noreferrer"><Icon name="external" size={15} />{t(language, "viewLive")}<Icon name="external" size={12} /></a>}
    </div>
  </article>;
}

function ProjectBrowser() {
  const language = useContext(LanguageContext);
  const viewProfile = useContext(ProfileContext);
  const [selectedType, setSelectedType] = useState("");
  const typeMap = new Map<string, LocalizedText>();
  for (const project of viewProfile.projects) {
    const key = project.type.vi.trim();
    if (key) typeMap.set(key, project.type);
  }
  const types = [...typeMap.values()];
  const projects = viewProfile.projects.filter((project) => !selectedType || project.type.vi.trim() === selectedType);
  return <div className="project-browser">
    <div className="project-filters" role="group" aria-label={t(language, "projectTypeFilters")}>
      <button className={`project-filter${selectedType === "" ? " selected" : ""}`} aria-pressed={selectedType === ""} onClick={() => setSelectedType("")}>{t(language, "allProjects")}</button>
      {types.map((type) => <button key={type.vi} className={`project-filter${selectedType === type.vi.trim() ? " selected" : ""}`} aria-pressed={selectedType === type.vi.trim()} onClick={() => setSelectedType(type.vi.trim())}>{text(type, language)}</button>)}
    </div>
    <div className="project-grid">{projects.map((project) => <ProjectCard key={project.id} project={project} index={viewProfile.projects.indexOf(project)} />)}</div>
  </div>;
}

function imageCategoryLabel(category: string, language: Language): string {
  if (language === "en") {
    if (category === "Đi chơi") return "Outings";
    if (category === "Game") return "Games";
    if (category === "Chưa phân loại") return "Uncategorized";
    if (category === "Ảnh đại diện") return "Profile photos";
  }
  return category;
}

function ImageGallery() {
  const language = useContext(LanguageContext);
  const viewProfile = useContext(ProfileContext);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [page, setPage] = useState(0);
  const [imagesPerPage, setImagesPerPage] = useState(12);
  const [lightboxImage, setLightboxImage] = useState<ViewProfile["images"][number] | null>(null);
  const categoryTabList = useRef<HTMLDivElement>(null);
  const photoGrid = useRef<HTMLDivElement>(null);
  const lightbox = useRef<HTMLDialogElement>(null);
  const categories = [...new Set(viewProfile.images.map((image) => image.category))]
    .sort((left, right) => {
      const order = (category: string) => category === "Đi chơi" ? 0 : category === "Game" ? 1 : category === "Chưa phân loại" ? 3 : 2;
      return order(left) - order(right) || left.localeCompare(right, language === "vi" ? "vi" : "en");
    });
  const activeCategory = categories.includes(selectedCategory) ? selectedCategory : "";
  const categoryOptions = [{ value: "", label: t(language, "allImageCategories") }, ...categories.map((category) => ({ value: category, label: imageCategoryLabel(category, language) }))];
  const selectedCategoryIndex = Math.max(0, categoryOptions.findIndex((option) => option.value === activeCategory));
  const filteredImages = viewProfile.images.filter((image) => !activeCategory || image.category === activeCategory);
  const lightboxIndex = lightboxImage ? filteredImages.findIndex((image) => image.id === lightboxImage.id) : -1;
  const pageCount = Math.ceil(filteredImages.length / imagesPerPage);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const images = filteredImages.slice(currentPage * imagesPerPage, (currentPage + 1) * imagesPerPage);
  useEffect(() => {
    const grid = photoGrid.current;
    if (!grid) return;
    const updatePageSize = () => {
      const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length;
      if (columns) setImagesPerPage(columns * 3);
    };
    updatePageSize();
    const observer = new ResizeObserver(updatePageSize);
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);
  useEffect(() => setPage(0), [activeCategory]);
  useEffect(() => {
    if (lightboxImage && lightbox.current && !lightbox.current.open) lightbox.current.showModal();
  }, [lightboxImage]);
  if (!viewProfile.images.length) return <EmptyState />;
  function handleCategoryKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % categoryOptions.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + categoryOptions.length) % categoryOptions.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = categoryOptions.length - 1;
    else return;
    event.preventDefault();
    setSelectedCategory(categoryOptions[next].value);
    categoryTabList.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus({ preventScroll: true });
  }
  return <div className="image-gallery-browser">
    <div className="gallery-heading"><span className="cell-label">{t(language, "gallery")}</span><span>{t(language, "galleryCaption")}</span></div>
    <div className="project-filters gallery-category-tabs" role="tablist" aria-label={t(language, "imageCategory")} ref={categoryTabList}>
      {categoryOptions.map((option, index) => <button key={option.value || "all"} id={`gallery-category-tab-${index}`} role="tab" aria-controls="gallery-category-panel" aria-selected={activeCategory === option.value} tabIndex={activeCategory === option.value ? 0 : -1} className={`project-filter${activeCategory === option.value ? " selected" : ""}`} onClick={() => setSelectedCategory(option.value)} onKeyDown={(event) => handleCategoryKey(event, index)}>{option.label}</button>)}
    </div>
    <div className="photo-gallery" ref={photoGrid} role="tabpanel" id="gallery-category-panel" aria-labelledby={`gallery-category-tab-${selectedCategoryIndex}`} tabIndex={0}>{images.map((image) => <GalleryPhoto key={image.id} image={image} onOpen={() => setLightboxImage(image)} />)}</div>
    {pageCount > 1 && <nav className="gallery-pagination" aria-label={t(language, "galleryPagination")}><button className="project-filter" onClick={() => setPage(Math.max(0, currentPage - 1))} disabled={currentPage === 0}>{t(language, "previousGalleryPage")}</button><span aria-live="polite">{language === "vi" ? `Trang ${currentPage + 1}/${pageCount}` : `Page ${currentPage + 1}/${pageCount}`}</span><button className="project-filter" onClick={() => setPage(Math.min(pageCount - 1, currentPage + 1))} disabled={currentPage >= pageCount - 1}>{t(language, "nextGalleryPage")}</button></nav>}
    <dialog ref={lightbox} className="modal image-lightbox" aria-label={t(language, "galleryViewer")} onClose={() => setLightboxImage(null)} onClick={(event) => { if (event.target === event.currentTarget) lightbox.current?.close(); }}>
      <div className="image-lightbox-toolbar"><span>{lightboxImage ? imageCategoryLabel(lightboxImage.category, language) : ""}</span><button type="button" className="icon-button" aria-label={t(language, "closeGalleryViewer")} onClick={() => lightbox.current?.close()}><Icon name="close" size={18} /></button></div>
      {lightboxImage && <div className="image-lightbox-stage" onKeyDown={(event) => {
        if (event.key === "ArrowLeft" && lightboxIndex > 0) { event.preventDefault(); setLightboxImage(filteredImages[lightboxIndex - 1]); }
        if (event.key === "ArrowRight" && lightboxIndex >= 0 && lightboxIndex < filteredImages.length - 1) { event.preventDefault(); setLightboxImage(filteredImages[lightboxIndex + 1]); }
      }}><button type="button" className="icon-button image-lightbox-nav previous" aria-label={t(language, "previousGalleryImage")} disabled={lightboxIndex <= 0} onClick={() => setLightboxImage(filteredImages[lightboxIndex - 1])}><Icon name="arrow" size={20} /></button><img className="image-lightbox-photo" src={lightboxImage.url} alt={text(lightboxImage.caption, language) || (language === "vi" ? "Ảnh trong thư viện" : "Gallery photo")} /><button type="button" className="icon-button image-lightbox-nav next" aria-label={t(language, "nextGalleryImage")} disabled={lightboxIndex < 0 || lightboxIndex >= filteredImages.length - 1} onClick={() => setLightboxImage(filteredImages[lightboxIndex + 1])}><Icon name="arrow" size={20} /></button></div>}
    </dialog>
  </div>;
}

function TabContent({ active, onNavigate }: { active: TabId; onNavigate: (index: number) => void }) {
  const language = useContext(LanguageContext);
  const viewProfile = useContext(ProfileContext);
  const hideEmpty = useContext(HideEmptyContext);
  if (active === "anh") return <ImageGallery />;
  if (active === "tong-quan") return <><CellGrid cells={viewProfile.overview} /><OverviewDetails onNavigate={onNavigate} /></>;
  if (active === "ky-nang") return <div className="info-grid skills-grid">{viewProfile.skills.map((group, i) => <InfoCell key={text(group.label, language)} label={text(group.label, language)} number={`0${i + 1}`} wide={i === viewProfile.skills.length - 1}><div className="chips">{group.items.map((item) => <Chip key={text(item, language)} variant={i === 0 ? "accent" : "default"}>{text(item, language)}</Chip>)}</div></InfoCell>)}</div>;
  if (active === "du-an") return <ProjectBrowser />;
  if (active === "so-thich") {
    const hobbyTexts = (value: ViewProfile["hobbies"][number]["value"]) => Array.isArray(value)
      ? value.map((item) => text(item, language)).filter(Boolean)
      : text(value, language) ? [text(value, language)] : [];
    const hobbies = hideEmpty ? viewProfile.hobbies.filter((cell) => hobbyTexts(cell.value).length > 0) : viewProfile.hobbies;
    if (!hobbies.length) return <EmptyState />;
    return <><div className="info-grid">{hobbies.map((cell, i) => { const values = hobbyTexts(cell.value); return <div className="info-cell" key={text(cell.label, language)}><span className={`hobby-icon hobby-icon-${i}`}><Icon name={i === 0 ? "music" : i === 1 ? "overview" : "camera"} size={20} /></span><div className="cell-label"><span>{text(cell.label, language)}</span><span className="cell-number">0{i + 1}</span></div><p className="cell-hint">{text(cell.hint, language)}</p><div className="cell-value">{values.length ? <div className="chips">{values.map((value, index) => <span className="chip hobby-value-chip" key={`${value}-${index}`}>{value}</span>)}</div> : <PlaceholderTag />}</div></div>; })}</div></>;
  }
  if (active === "tinh-cach") return <CellGrid cells={viewProfile.personality} />;
  if (active === "loi-song") return <CellGrid cells={viewProfile.lifestyle} />;
  if (active === "phong-cach") return <CellGrid cells={viewProfile.style} />;
  if (active === "suc-khoe") return <><CellGrid cells={viewProfile.health} health /><p className="privacy-note"><Icon name="heart" size={15} />{t(language, "healthPrivacy")}</p></>;
  const contacts = hideEmpty ? viewProfile.contacts.filter((contact) => contact.value.trim()) : viewProfile.contacts;
  return contacts.length ? <div className="contact-grid">{contacts.map((contact) => <ContactRow key={contact.id} contact={contact} />)}</div> : <EmptyState />;
}

function AppTab({ index, active, onSelect, onKeyDown }: { index: number; active: boolean; onSelect: () => void; onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void }) {
  const language = useContext(LanguageContext);
  const tab = visibleTabs[index];
  return <button role="tab" id={`tab-${index}`} aria-controls={`panel-${index}`} aria-selected={active} tabIndex={active ? 0 : -1} className={`tab${active ? " active" : ""}`} onClick={onSelect} onKeyDown={onKeyDown}><Icon name={tab.icon} size={16} /><span>{text(tab.label, language)}</span></button>;
}

function OverviewDetails({ onNavigate }: { onNavigate: (index: number) => void }) {
  const language = useContext(LanguageContext);
  const viewProfile = useContext(ProfileContext);
  const goalValue = viewProfile.lifestyle[2]?.value;
  const currentGoal = Array.isArray(goalValue) ? goalValue.find((value) => text(value, language)) : goalValue;
  return <div className="overview-details">
    <article className="personal-note-card">
      <div className="detail-card-label"><Icon name="music" size={15} /><span>{t(language, "overviewDetailLabel")}</span></div>
      <h3>{t(language, "overviewDetailTitle")}</h3>
      <p>{t(language, "overviewDetailBody")}</p>
      <div className="interest-buttons">
        {["music", "overview", "camera"].map((icon, index) => <button key={icon} onClick={() => onNavigate(index === 2 ? visibleTabIndex("anh") : visibleTabIndex("so-thich"))}><Icon name={icon as IconName} size={14} /><span>{index === 0 ? t(language, "sideHobbies") : index === 1 ? t(language, "heroInterestHobbies") : t(language, "gallery")}</span><Icon name="arrow" size={12} /></button>)}
      </div>
    </article>
    <button className="current-chapter" onClick={() => onNavigate(5)}>
      <span className="detail-card-label"><span className="chapter-dot" />{t(language, "overviewCurrentLabel")}</span>
      <h3>{t(language, "overviewCurrentTitle")}</h3>
      <p>{text(currentGoal, language) || t(language, "placeholder")}</p>
      <span className="chapter-link">{t(language, "overviewCurrentLink")}<Icon name="arrow" size={15} /></span>
      <span className="chapter-decoration" aria-hidden="true">01</span>
    </button>
  </div>;
}

function DesktopSidebar({ side, active, onSelect }: { side: "left" | "right"; active: number; onSelect: (index: number) => void }) {
  const language = useContext(LanguageContext);
  const viewProfile = useContext(ProfileContext);
  if (side === "left") return <aside className="desktop-sidebar sidebar-left" aria-label={t(language, "sideToc")}>
    <div className="sidebar-heading"><span />{t(language, "sideToc")}</div>
    <nav className="sidebar-index" aria-label={t(language, "tabList")}>
      {visibleTabs.map((tab, index) => <button key={tab.id} className={active === index ? "selected" : ""} aria-current={active === index ? "page" : undefined} onClick={() => onSelect(index)}><span className="sidebar-index-number">0{index + 1}</span><span>{text(tab.label, language)}</span>{active === index && <span className="sidebar-active-dot" />}</button>)}
    </nav>
    <div className="sidebar-position"><span className="sidebar-position-track"><span style={{ height: `${((active + 1) / visibleTabs.length) * 100}%` }} /></span><span>{t(language, "sideProgress")}<small>{text(visibleTabs[active].label, language)}</small></span><span className="sidebar-position-number">0{active + 1}<small>{t(language, "sectionCount")}</small></span></div>
    <p className="sidebar-margin-note">{t(language, "sideSkipNote")}</p>
  </aside>;
  return <aside className="desktop-sidebar sidebar-right" aria-label={t(language, "sidebarGreetingLabel")}>
    <div className="sidebar-greeting"><span className="sidebar-star"><Icon name="spark" size={25} /></span><span className="sidebar-eyebrow">{t(language, "sidebarGreetingLabel")}</span><h2>{t(language, "sideTitle")}</h2><p>{t(language, "sideBody")}</p><span className="sidebar-signature">{text(viewProfile.nickname, language)}<span>.</span></span><button className="sidebar-contact" onClick={() => onSelect(visibleTabIndex("lien-he"))}>{t(language, "sideContact")}<Icon name="arrow" size={14} /></button><span className="postcard-corner" aria-hidden="true" /></div>
    <div className="sidebar-interests"><span className="sidebar-eyebrow">{t(language, "sideQuickTitle")}</span><button onClick={() => onSelect(visibleTabIndex("so-thich"))}><Icon name="music" size={14} /><span>{t(language, "sidebarInterestMusic")}</span><Icon name="arrow" size={11} /></button><button onClick={() => onSelect(visibleTabIndex("lien-he"))}><Icon name="chat" size={14} /><span>{t(language, "sidebarInterestPhotos")}</span><Icon name="arrow" size={11} /></button></div>
    <span className="sidebar-bottom-note"><span />{t(language, "sidebarBottom")}</span>
  </aside>;
}

export default function App() {
  const [viewProfile, setViewProfile] = useState<ViewProfile>(() => bundledView());
  const [adminContent, setAdminContent] = useState<AdminContent | null>(null);
  const [savedContent, setSavedContent] = useState<AdminContent | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [saveError, setSaveError] = useState("");
  const [importCandidate, setImportCandidate] = useState<unknown>(null);
  const [discardAction, setDiscardAction] = useState<"cancel" | "logout" | null>(null);
  const dirty = Boolean(adminContent && savedContent && JSON.stringify(adminContent) !== JSON.stringify(savedContent));
  const displayedProfile = previewMode && adminContent ? publicToView(filterPublic(adminContent), true) : viewProfile;
  const localizedUi: Record<Language, Record<string, string>> = {
    vi: { login: "Đăng nhập", loginTitle: "Đăng nhập quản trị", loginDescription: "Đăng nhập để chỉnh sửa hồ sơ cá nhân.", username: "Tên đăng nhập", password: "Mật khẩu", loginSubmit: "Đăng nhập", loginBusy: "Đang đăng nhập…", edit: "Chế độ chỉnh sửa", logout: "Đăng xuất", saving: "Đang lưu…", save: "Lưu thay đổi", cancel: "Hủy", dirty: "Có thay đổi chưa lưu", saved: "Đã lưu thay đổi.", saveError: "Chưa lưu được. Hãy kiểm tra kết nối rồi thử lại.", imageTooLarge: "Ảnh vẫn vượt quá 600 KB sau khi nén. Hãy chọn ảnh khác hoặc giảm độ phân giải.", imageCompressionFailed: "Không thể nén ảnh này. Hãy thử ảnh JPEG, PNG hoặc WebP khác.", cancelConfirm: "Bỏ các thay đổi chưa lưu?", export: "Xuất JSON", import: "Nhập JSON", importTitle: "Xem trước bản sao lưu", importConfirm: "Thay thế nội dung hiện tại bằng bản sao lưu này?", importError: "Tệp JSON không hợp lệ hoặc không thể nhập.", importSuccess: "Đã nhập bản sao lưu.", backupInfo: "Bản sao lưu gồm nội dung và ảnh đang lưu.", loading: "Đang tải…" },
    en: { login: "Sign in", loginTitle: "Owner sign in", loginDescription: "Sign in to edit this personal profile.", username: "Username", password: "Password", loginSubmit: "Sign in", loginBusy: "Signing in…", edit: "Edit mode", logout: "Sign out", saving: "Saving…", save: "Save changes", cancel: "Cancel", dirty: "Unsaved changes", saved: "Changes saved.", saveError: "Could not save. Check your connection and try again.", imageTooLarge: "The image is still over 600 KB after compression. Choose another image or reduce its resolution.", imageCompressionFailed: "This image could not be compressed. Try another JPEG, PNG, or WebP image.", cancelConfirm: "Discard unsaved changes?", export: "Export JSON", import: "Import JSON", importTitle: "Backup preview", importConfirm: "Replace current content with this backup?", importError: "The JSON file is invalid or could not be imported.", importSuccess: "Backup imported.", backupInfo: "The backup includes content and stored images.", loading: "Loading…" },
  };
  const previewUi: Record<Language, Record<string, string>> = { vi: { preview: "Xem trước", backToEditing: "Quay lại chỉnh sửa" }, en: { preview: "Preview", backToEditing: "Back to editing" } };
  const uiText = (key: string) => previewUi[language][key] ?? (localizedUi[language][key] ?? key).replace(/600 KB/g, "1.5 MB");
  const reportImageFailure = async (url: string) => {
    try {
      const response = await fetch(url, { credentials: "same-origin", cache: "no-store" });
      const contentType = response.headers.get("Content-Type") ?? "không rõ";
      let detail = "";
      if (!response.ok) {
        try { detail = (await response.json() as { error?: string }).error ?? ""; } catch { /* Keep the status code. */ }
        setNotice(language === "vi" ? `Không tải được ảnh (HTTP ${response.status})${detail ? `: ${detail}` : ""} · ${url}` : `Could not load image (HTTP ${response.status})${detail ? `: ${detail}` : ""} · ${url}`);
      } else if (!contentType.toLowerCase().startsWith("image/")) {
        setNotice(language === "vi" ? `Đường dẫn ảnh trả về ${contentType}, không phải dữ liệu ảnh · ${url}` : `Image URL returned ${contentType}, not image data · ${url}`);
      } else {
        const bytes = new Uint8Array(await response.arrayBuffer());
        const prefix = Array.from(bytes.slice(0, 12), (byte) => byte.toString(16).padStart(2, "0")).join(" ") || "rỗng";
        setNotice(language === "vi" ? `Ảnh trả về HTTP ${response.status} · ${contentType} · ${bytes.byteLength} byte · đầu tệp: ${prefix} · ${url}` : `Image response HTTP ${response.status} · ${contentType} · ${bytes.byteLength} bytes · file prefix: ${prefix} · ${url}`);
      }
    } catch {
      setNotice(language === "vi" ? `Không kết nối được tới đường dẫn ảnh · ${url}` : `Could not connect to the image URL · ${url}`);
    }
  };
  const [language, setLanguage] = useState<Language>(() => {
    try { return localStorage.getItem("language") === "en" ? "en" : "vi"; }
    catch { return "vi"; }
  });
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "light" || saved === "dark") return saved === "dark";
    } catch { /* Storage can be unavailable in private browsing contexts. */ }
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const tabFromHash = () => {
    const index = visibleTabs.findIndex((tab) => `#${tab.id}` === window.location.hash);
    return index < 0 ? 0 : index;
  };
  const [active, setActive] = useState(tabFromHash);
  const [hideEmpty, setHideEmpty] = useState(false);
  const tabList = useRef<HTMLDivElement>(null);
  const loginDialog = useRef<HTMLDialogElement>(null);
  const api = async (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    if (init.method && init.method !== "GET") headers.set("X-Requested-With", "fetch");
    const response = await fetch(url, { ...init, headers, credentials: "same-origin" });
    if (!response.ok) {
      let message = "";
      try { message = (await response.json() as { error?: string }).error ?? ""; } catch { /* Keep a localized fallback. */ }
      throw new Error(message || `Request failed (${response.status})`);
    }
    return response;
  };
  const loadPublic = async () => {
    try { const response = await api("/api/content"); setViewProfile(publicToView(await response.json())); } catch { /* Bundled data remains available when the Worker is offline. */ }
  };
  const loadAdmin = async () => {
    const response = await api("/api/admin/content");
    const snapshot = await response.json() as AdminContent;
    setAdminContent(snapshot); setSavedContent(snapshot); setViewProfile(publicToView(snapshot, true));
  };
  useEffect(() => {
    void loadPublic();
    void api("/api/auth/me").then(async (response) => {
      const status = await response.json() as { authenticated?: boolean };
      if (status.authenticated) { setAuthenticated(true); try { await loadAdmin(); } catch { setAuthenticated(false); } }
    }).catch(() => undefined);
  }, []);
  useEffect(() => { if (editMode && adminContent) setViewProfile(publicToView(adminContent, true)); }, [adminContent, editMode]);
  useEffect(() => {
    if (!authenticated) {
      window.profileLogin = async (username, password) => {
        try {
          await api("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
          setAuthenticated(true); setEditMode(true); await loadAdmin(); setNotice(language === "vi" ? "Đăng nhập thành công." : "Signed in successfully.");
        } catch (error) {
          setAuthenticated(false); setEditMode(false);
          if (error instanceof Error) throw error;
          throw new Error(language === "vi" ? "Không thể đăng nhập lúc này." : "Unable to sign in right now.");
        }
      };
    } else {
      delete window.profileLogin;
    }
    return () => { delete window.profileLogin; };
  }, [authenticated, language]);
  useEffect(() => {
    if (!loginOpen) return;
    const dialog = loginDialog.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, [loginOpen]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const finishLogout = async () => {
    setBusy(true);
    try { await api("/api/auth/logout", { method: "POST" }); } catch { /* Local UI still clears the session state. */ }
    setAuthenticated(false); setEditMode(false); setPreviewMode(false); setAdminContent(null); setSavedContent(null); await loadPublic(); setBusy(false);
  };
  const submitLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError("");
    setLoginBusy(true);
    try {
      if (!window.profileLogin) throw new Error(language === "vi" ? "Chưa thể đăng nhập lúc này. Hãy tải lại trang rồi thử lại." : "Sign in is unavailable. Reload the page and try again.");
      await window.profileLogin(loginUsername, loginPassword);
      setLoginOpen(false);
      setLoginPassword("");
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : language === "vi" ? "Không thể đăng nhập lúc này." : "Unable to sign in right now.");
      setLoginPassword("");
    } finally {
      setLoginBusy(false);
    }
  };
  const logout = async () => {
    if (dirty) { setDiscardAction("logout"); return; }
    await finishLogout();
  };
  const discardEdits = async () => {
    if (!adminContent || !savedContent) return;
    const savedIds = new Set(savedContent.images.map((image) => image.id));
    const newIds = adminContent.images.filter((image) => !savedIds.has(image.id)).map((image) => image.id);
    for (const id of newIds) { try { await api(`/api/admin/images/${encodeURIComponent(id)}`, { method: "DELETE" }); } catch { /* An orphan remains private and can be removed later. */ } }
    setAdminContent(savedContent); setViewProfile(publicToView(savedContent)); setEditMode(false); setPreviewMode(false);
  };
  const cancelEdits = async () => {
    if (dirty) { setDiscardAction("cancel"); return; }
    await discardEdits();
  };
  const confirmDiscard = async () => {
    const action = discardAction; setDiscardAction(null);
    if (action === "logout") await finishLogout();
    else if (action === "cancel") await discardEdits();
  };
  const saveEdits = async () => {
    if (!adminContent) return;
    setBusy(true);
    setSaveError("");
    try {
      const ordered = { ...adminContent, images: adminContent.images.map((image, position) => ({ ...image, position })) };
      await api("/api/admin/content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ordered) });
      setAdminContent(ordered); setSavedContent(ordered); setViewProfile(publicToView(ordered)); setNotice(uiText("saved"));
    } catch (error) { setSaveError(error instanceof Error ? error.message : uiText("saveError")); }
    finally { setBusy(false); }
  };
  const resizeAndUpload = async (files: File[], category: string, replaceId?: string) => {
    setBusy(true);
    let uploadedCount = 0;
    const errors: string[] = [];
    try {
      for (const file of files) {
        try {
          const image = await createImageBitmap(file);
          const scale = Math.min(1, 2000 / Math.max(image.width, image.height));
          const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.width * scale)); canvas.height = Math.max(1, Math.round(image.height * scale));
          const context = canvas.getContext("2d");
          if (!context) { image.close(); throw new Error(uiText("imageCompressionFailed")); }
          context.drawImage(image, 0, 0, canvas.width, canvas.height); image.close();
          const makeJpegFallback = async () => {
            const jpegCanvas = document.createElement("canvas"); jpegCanvas.width = canvas.width; jpegCanvas.height = canvas.height;
            const jpegContext = jpegCanvas.getContext("2d");
            if (!jpegContext) return null;
            jpegContext.fillStyle = "#fff"; jpegContext.fillRect(0, 0, jpegCanvas.width, jpegCanvas.height); jpegContext.drawImage(canvas, 0, 0);
            for (let jpegQuality = 0.82; jpegQuality >= 0.38; jpegQuality -= 0.1) {
              const jpeg = await new Promise<Blob | null>((resolve) => jpegCanvas.toBlob(resolve, "image/jpeg", jpegQuality));
              if (jpeg && jpeg.size <= MAX_IMAGE_BYTES) return jpeg;
            }
            return null;
          };
          let blob: Blob | null = null; let quality = 0.88;
          while (quality >= 0.38) { blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality)); if (blob && blob.size <= MAX_IMAGE_BYTES) break; quality -= 0.1; }
          if (!blob) throw new Error(uiText("imageCompressionFailed"));
          if (blob.size > MAX_IMAGE_BYTES) blob = await makeJpegFallback();
          if (!blob) throw new Error(uiText("imageTooLarge"));
          try { const decoded = await createImageBitmap(blob); decoded.close(); }
          catch {
            blob = await makeJpegFallback();
            if (!blob) throw new Error(uiText("imageCompressionFailed"));
            try { const decoded = await createImageBitmap(blob); decoded.close(); }
            catch { throw new Error(uiText("imageCompressionFailed")); }
          }
          if (!["image/jpeg", "image/png", "image/webp"].includes(blob.type)) throw new Error(uiText("imageCompressionFailed"));
          const extension = blob.type === "image/jpeg" ? "jpg" : blob.type === "image/png" ? "png" : "webp";
          const form = new FormData(); form.set("file", new File([blob], `upload.${extension}`, { type: blob.type })); form.set("category", category); form.set("caption", JSON.stringify({ value: { vi: "", en: "" }, visibility: "public" })); if (replaceId) form.set("replaceId", replaceId);
          const response = await api("/api/admin/images", { method: "POST", body: form }); const uploaded = await response.json() as AdminContent["images"][number];
          setAdminContent((previous) => previous ? { ...previous, images: previous.images.some((row) => row.id === uploaded.id) ? previous.images.map((row) => row.id === uploaded.id ? { ...uploaded, visibility: "public" as const } : row) : [...previous.images, { ...uploaded, visibility: "public" as const }], sections: active === 0 ? { ...previous.sections, hero: { ...previous.sections.hero, fields: { ...previous.sections.hero.fields, photo: { value: `/api/images/${uploaded.id}`, visibility: "public" } } } } : previous.sections } : previous);
          uploadedCount += 1;
        } catch (error) {
          errors.push(error instanceof Error ? error.message : uiText("saveError"));
        }
      }
      if (uploadedCount === files.length && uploadedCount === 1) setNotice(t(language, "uploadSuccess"));
      else if (!errors.length) setNotice(language === "vi" ? `Đã tải lên ${uploadedCount} ảnh.` : `Uploaded ${uploadedCount} photos.`);
      else if (uploadedCount) setNotice(language === "vi" ? `Đã tải lên ${uploadedCount}/${files.length} ảnh. Ảnh còn lại tải không thành công.` : `Uploaded ${uploadedCount} of ${files.length} photos. The remaining uploads failed.`);
      else setNotice(errors[0] ?? uiText("saveError"));
    } catch (error) { setNotice(error instanceof Error ? error.message : uiText("saveError")); }
    finally { setBusy(false); }
  };
  const exportBackup = async () => {
    try { const response = await api("/api/admin/export"); const blob = await response.blob(); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "personal-information-backup.json"; link.click(); URL.revokeObjectURL(url); }
    catch (error) { setNotice(error instanceof Error ? error.message : uiText("saveError")); }
  };
  const importFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file || file.size > 20 * 1024 * 1024) { setNotice(uiText("importError")); return; }
    try { const value: unknown = JSON.parse(await file.text()); if (!value || typeof value !== "object" || (value as { version?: unknown }).version !== 1 || !Array.isArray((value as { projects?: unknown }).projects) || !Array.isArray((value as { images?: unknown }).images) || !(value as { sections?: unknown }).sections || typeof (value as { sections?: unknown }).sections !== "object") throw new Error(); setImportCandidate(value); }
    catch { setNotice(uiText("importError")); }
  };
  const confirmImport = async () => {
    setBusy(true);
    try { await api("/api/admin/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(importCandidate) }); await loadAdmin(); setImportCandidate(null); setNotice(uiText("importSuccess")); }
    catch (error) { setNotice(error instanceof Error ? error.message : uiText("importError")); }
    finally { setBusy(false); }
  };
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    themeColor?.setAttribute("content", dark ? "#0b1114" : "#f1f4f6");
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch { /* Ignore unavailable storage. */ }
  }, [dark]);
  useEffect(() => {
    document.documentElement.lang = language;
    try { localStorage.setItem("language", language); } catch { /* Ignore unavailable storage. */ }
  }, [language]);
  useEffect(() => {
    const updateFromHash = () => setActive(tabFromHash());
    window.addEventListener("hashchange", updateFromHash);
    return () => window.removeEventListener("hashchange", updateFromHash);
  }, []);
  useEffect(() => {
    const hash = `#${visibleTabs[active].id}`;
    if (window.location.hash !== hash) window.history.replaceState(null, "", hash);
  }, [active]);
  useEffect(() => {
    const list = tabList.current;
    const button = list?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[active];
    if (!list || !button) return;
    const left = button.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft;
    if (left < list.scrollLeft + 6 || left + button.offsetWidth > list.scrollLeft + list.clientWidth - 6) {
      list.scrollTo({ left: left - (list.clientWidth - button.offsetWidth) / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }
  }, [active]);
  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % visibleTabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + visibleTabs.length) % visibleTabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = visibleTabs.length - 1;
    else return;
    event.preventDefault(); setActive(next);
    tabList.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus({ preventScroll: true });
  }
  return <LanguageContext.Provider value={language}><ProfileContext.Provider value={displayedProfile}><ImageErrorContext.Provider value={reportImageFailure}><HideEmptyContext.Provider value={hideEmpty}><div className={`site${dark ? " dark" : ""}`}><div className="desktop-layout">
    <DesktopSidebar side="left" active={active} onSelect={setActive} />
    <div className="page-shell">
    <header className="site-header"><a className="wordmark" href="#" aria-label={t(language, "top")}><span className="brand-mark">hn<span>.</span></span><span className="brand-divider" /><span>{t(language, "tagline")}</span></a><div className="header-controls">{!authenticated && <button className="secondary-button owner-control" onClick={() => { setLoginError(""); setLoginOpen(true); }}>{uiText("login")}</button>}{authenticated && <><button className={`secondary-button owner-control${editMode ? " selected" : ""}`} aria-pressed={editMode} onClick={() => { if (editMode) void cancelEdits(); else setEditMode(true); }}>{uiText("edit")}</button><button className="secondary-button owner-control" onClick={() => void logout()}>{uiText("logout")}</button></>}<div className="language-toggle" role="group" aria-label={t(language, "language")}><button className={language === "vi" ? "selected" : ""} aria-pressed={language === "vi"} onClick={() => setLanguage("vi")} aria-label="Tiếng Việt">VI</button><span aria-hidden="true">|</span><button className={language === "en" ? "selected" : ""} aria-pressed={language === "en"} onClick={() => setLanguage("en")} aria-label="English">EN</button></div><span className="control-divider" /><ThemeToggle dark={dark} onToggle={() => setDark(!dark)} /></div></header>
      <main><section className="hero" aria-labelledby="profile-name"><div className="hero-registration"><span><span />{t(language, "heroRegistration")}</span><span>{text(displayedProfile.location, language)}</span></div><div className="hero-profile"><PhotoFrame /><div className="hero-identity"><p className="eyebrow">{t(language, "profile")}</p><h1 id="profile-name">{text(displayedProfile.nickname, language)}<span>.</span></h1><p className="real-name">{text(displayedProfile.fullName, language)}</p><div className="hero-interests"><button onClick={() => setActive(1)}><Icon name="code" size={12} />{t(language, "heroInterestSkills")}</button><span>·</span><button onClick={() => setActive(3)}><Icon name="music" size={12} />{t(language, "heroInterestHobbies")}</button><span>·</span><button onClick={() => setActive(visibleTabIndex("lien-he"))}><Icon name="chat" size={12} />{t(language, "heroInterestContact")}</button></div></div><span className="hero-hello"><span className="hello-ring"><Icon name="spark" size={21} /></span><span>{t(language, "hello")}<small>{t(language, "sideGreeting")}</small></span></span></div>
      {!hideEmpty && <div className="intro-area"><span className="intro-quote" aria-hidden="true">“</span>{text(displayedProfile.intro, language) || <PlaceholderTag>{t(language, "introPlaceholder")}</PlaceholderTag>}<span className="intro-guides" aria-hidden="true"><i /><i /></span></div>}
      <div className="hero-bottom"><span><Icon name="pin" size={14} />{text(displayedProfile.location, language) || <PlaceholderTag>{t(language, "locationPlaceholder")}</PlaceholderTag>}</span><span>{t(language, "heroNote")}<Icon name="spark" size={13} /></span></div></section>
      <div className="tab-bar" role="tablist" aria-label={t(language, "tabList")} ref={tabList}>{visibleTabs.map((tab, index) => <AppTab key={tab.id} index={index} active={active === index} onSelect={() => setActive(index)} onKeyDown={(event) => handleTabKey(event, index)} />)}</div>
      <div className="content-toolbar"><span className="section-kicker"><span />{editMode && !previewMode ? t(language, "editCurrentSection") : active === 0 ? t(language, "welcome") : t(language, "more")}</span>{(!editMode || previewMode) && <button className={`empty-toggle${hideEmpty ? " enabled" : ""}`} aria-pressed={hideEmpty} onClick={() => setHideEmpty(!hideEmpty)}><Icon name={hideEmpty ? "eye-off" : "eye"} size={14} /><span>{hideEmpty ? t(language, "showEmpty") : t(language, "hideEmpty")}</span><span className="switch-track"><span /></span></button>}</div>
      <section className="content-panel" role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`} tabIndex={0}><div key={active} className="panel-content"><div className="panel-heading"><div className="panel-title-group"><span className="panel-emblem"><Icon name={visibleTabs[active].icon} size={21} /></span><div><h2>{active === 0 ? t(language, "who") : text(visibleTabs[active].label, language)}</h2><p>{text(displayedProfile.tabDescriptions[visibleTabs[active].id], language)}</p></div></div><span className="section-number" aria-hidden="true">0{active + 1}<span>{t(language, "sectionCount")}</span></span></div>{editMode && adminContent && !previewMode ? <ProfileEditor activeTab={visibleTabs[active].id} language={language} data={adminContent} setData={setAdminContent as React.Dispatch<React.SetStateAction<AdminContent>>} onUpload={resizeAndUpload} onImageError={reportImageFailure} /> : <TabContent active={visibleTabs[active].id} onNavigate={setActive} />}</div>{(!editMode || previewMode) && <><div className="panel-footnote"><Icon name="spark" size={14} /><span>{visibleTabs[active].id === "lien-he" ? t(language, "contactFootnote") : t(language, "defaultFootnote")}</span><span className="footnote-line" /></div><nav className="panel-navigation" aria-label={t(language, "panelNavigation")}><div className="chapter-progress" aria-label={`${language === "vi" ? "Mục" : "Section"} ${active + 1} ${language === "vi" ? "trên" : "of"} ${visibleTabs.length}`}>{visibleTabs.map((tab, index) => <button key={tab.id} className={index === active ? "current" : ""} aria-label={`${language === "vi" ? "Đến mục" : "Go to section"} ${text(tab.label, language)}`} aria-current={index === active ? "step" : undefined} onClick={() => setActive(index)} />)}</div><div className="panel-navigation-buttons"><button className="previous-panel icon-button" aria-label={t(language, "previousPanel")} onClick={() => setActive((active + visibleTabs.length - 1) % visibleTabs.length)}><Icon name="arrow" size={15} /></button><button className="next-panel" onClick={() => setActive((active + 1) % visibleTabs.length)}><span>{t(language, "exploreNext")}<small>{text(visibleTabs[(active + 1) % visibleTabs.length].label, language)}</small></span><Icon name="arrow" size={17} /></button></div></nav></>}</section>
    </main><footer className="site-footer"><span>© 2026 {text(displayedProfile.nickname, language)}<span className="footer-separator">/</span>{t(language, "footer")}</span><span className="footer-signoff">{t(language, "thanks")}<Icon name="arrow" size={15} /></span></footer>
    {editMode && adminContent && <div className="editor-sticky" role="region" aria-label={uiText("edit")}><span className={dirty ? "dirty-indicator is-dirty" : "dirty-indicator"}>{dirty ? uiText("dirty") : uiText("saveHint")}</span><button className="secondary-button" onClick={() => setPreviewMode(!previewMode)} disabled={busy}>{uiText(previewMode ? "backToEditing" : "preview")}</button><button className="secondary-button" onClick={() => void exportBackup()} disabled={busy}>{uiText("export")}</button><label className="secondary-button import-button">{uiText("import")}<input type="file" accept="application/json,.json" onChange={importFile} /></label><button className="secondary-button" onClick={() => void cancelEdits()} disabled={busy}>{uiText("cancel")}</button><button className="primary-button" onClick={() => void saveEdits()} disabled={busy || !dirty}>{busy ? uiText("saving") : uiText("save")}</button>{saveError && <span className="save-error" role="alert">{saveError}</span>}</div>}
    {loginOpen && !authenticated && <dialog ref={loginDialog} className="modal login-modal" aria-labelledby="login-title" onCancel={(event) => { event.preventDefault(); setLoginOpen(false); }} onClose={() => setLoginOpen(false)} onClick={(event) => { if (event.target === event.currentTarget) setLoginOpen(false); }}>
      <div className="modal-heading"><div><h2 id="login-title">{uiText("loginTitle")}</h2><p className="modal-description">{uiText("loginDescription")}</p></div><button type="button" className="icon-button" aria-label={uiText("cancel")} onClick={() => setLoginOpen(false)}><Icon name="close" /></button></div>
      <form className="login-form" onSubmit={(event) => void submitLogin(event)}>
        <label className="form-label">{uiText("username")}<input className="text-input" name="username" type="text" autoComplete="username" maxLength={128} required autoFocus value={loginUsername} onChange={(event) => setLoginUsername(event.target.value)} /></label>
        <label className="form-label">{uiText("password")}<input className="text-input" name="password" type="password" autoComplete="current-password" maxLength={1024} required value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} /></label>
        {loginError && <p className="form-error" role="alert">{loginError}</p>}
        <div className="form-actions"><button type="button" className="secondary-button" disabled={loginBusy} onClick={() => setLoginOpen(false)}>{uiText("cancel")}</button><button type="submit" className="primary-button" disabled={loginBusy}>{loginBusy ? uiText("loginBusy") : uiText("loginSubmit")}</button></div>
      </form>
    </dialog>}
    {notice && <div className="app-toast" role="status">{notice}</div>}
    {importCandidate !== null && <dialog className="modal" open><div className="modal-heading"><h2>{uiText("importTitle")}</h2><button className="icon-button" aria-label={uiText("cancel")} onClick={() => setImportCandidate(null)}><Icon name="close" /></button></div><p className="modal-description">{uiText("backupInfo")} {uiText("importConfirm")}<br />{language === "vi" ? `Dự án: ${(importCandidate as { projects: unknown[] }).projects.length} · Ảnh: ${(importCandidate as { images: unknown[] }).images.length}` : `Projects: ${(importCandidate as { projects: unknown[] }).projects.length} · Photos: ${(importCandidate as { images: unknown[] }).images.length}`}</p><div className="form-actions"><button className="secondary-button" onClick={() => setImportCandidate(null)}>{uiText("cancel")}</button><button className="primary-button" disabled={busy} onClick={() => void confirmImport()}>{busy ? uiText("saving") : uiText("import")}</button></div></dialog>}
    {discardAction && <dialog className="modal" open><div className="modal-heading"><h2>{uiText("cancelConfirm")}</h2><button className="icon-button" aria-label={uiText("cancel")} onClick={() => setDiscardAction(null)}><Icon name="close" /></button></div><div className="form-actions"><button className="secondary-button" onClick={() => setDiscardAction(null)}>{language === "vi" ? "Tiếp tục chỉnh sửa" : "Keep editing"}</button><button className="primary-button" onClick={() => void confirmDiscard()}>{language === "vi" ? "Bỏ thay đổi" : "Discard changes"}</button></div></dialog>}
  </div><DesktopSidebar side="right" active={active} onSelect={setActive} /></div></div></HideEmptyContext.Provider></ImageErrorContext.Provider></ProfileContext.Provider></LanguageContext.Provider>;
}
