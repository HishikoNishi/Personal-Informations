import { useState, type Dispatch, type SetStateAction } from "react";
import { Icon } from "./Icons";
import type { IconName } from "./Icons";
import type { Language } from "./i18n";
import type { AdminContent } from "./content";
import { todayDateInputValue } from "./date";
import type { EditableField, EditableItem, SectionKey } from "../worker/model";
import { MAX_IMAGES } from "../worker/model";

const sectionForTab: Record<string, SectionKey> = {
  "tong-quan": "overview", "ky-nang": "skills", "so-thich": "hobbies", "tinh-cach": "personality",
  "loi-song": "lifestyle", "phong-cach": "style", "suc-khoe": "health", "lien-he": "contacts",
};
const labels: Record<Language, Record<string, string>> = {
  vi: { edit: "Chỉnh sửa nội dung", add: "Thêm mục", remove: "Xóa", up: "Lên", down: "Xuống", private: "Riêng tư", public: "Công khai", saveHint: "Các thay đổi chỉ hiển thị sau khi lưu.", addGroup: "Thêm nhóm", addChip: "Thêm kỹ năng", project: "Dự án", addProject: "Thêm dự án", gallery: "Ảnh sở thích", imageCounts: "Công khai: {public} · Riêng tư: {private} (đều tính giới hạn)", clearPrivateImages: "Xóa {count} ảnh riêng tư", confirmClearPrivate: "Xóa {count} ảnh riêng tư khỏi thư viện? Bấm Lưu thay đổi để xác nhận xóa khỏi cơ sở dữ liệu.", upload: "Tải ảnh lên", uploadHint: "Ảnh gốc có thể lớn hơn; tự nén còn tối đa 600 KB · JPEG, PNG hoặc WebP", dropImages: "Kéo thả ảnh vào đây hoặc chọn nhiều ảnh", uploading: "Đang tải ảnh lên…", galleryPrivateHint: "Ảnh vừa tải lên sẽ ở chế độ Công khai sau khi lưu. Bạn có thể chuyển ảnh riêng tư bằng nút bên cạnh ảnh.", imageLimitReached: "Đã đủ 24 ảnh. Xóa ảnh không dùng bên dưới, bấm Lưu thay đổi để giải phóng chỗ rồi tải tiếp.", imageBatchLimit: "Chỉ còn chỗ cho {count} ảnh. Hãy chọn lại số ảnh phù hợp.", addContact: "Thêm liên hệ", avatar: "Ảnh đại diện", removePhoto: "Gỡ ảnh", hero: "Thông tin đầu trang", profile: "Hồ sơ", tabDescription: "Mô tả mục này", tags: "Thẻ, cách nhau bằng dấu phẩy", repo: "Đường dẫn GitHub", live: "Đường dẫn dự án", icon: "Biểu tượng", style: "Giao diện", category: "Dòng phân loại", projectType: "Loại dự án", projectTypeHint: "Nhập loại mới để tạo bộ lọc; dùng cùng tên cho các dự án cùng nhóm.", addValue: "Thêm giá trị", removeValue: "Xóa giá trị", birthDate: "Ngày sinh", type: "Loại liên hệ", url: "Đường dẫn tùy chọn", label: "Nhãn", value: "Giá trị", hint: "Gợi ý", group: "Nhóm", mark: "Ký hiệu", monogram: "Chữ viết tắt", nickname: "Biệt danh", fullName: "Họ và tên", location: "Nơi ở", intro: "Giới thiệu", name: "Tên", description: "Mô tả" },
  en: { edit: "Edit content", add: "Add item", remove: "Delete", up: "Move up", down: "Move down", private: "Private", public: "Public", saveHint: "Changes appear after you save.", addGroup: "Add group", addChip: "Add skill", project: "Projects", addProject: "Add project", gallery: "Interest photos", imageCounts: "Public: {public} · Private: {private} (both count toward the limit)", clearPrivateImages: "Delete {count} private photos", confirmClearPrivate: "Delete {count} private photos from the gallery? Click Save changes to confirm deletion from the database.", upload: "Upload photo", uploadHint: "Originals can be larger; compressed to 600 KB max · JPEG, PNG, or WebP", dropImages: "Drop images here or choose multiple files", uploading: "Uploading photos…", galleryPrivateHint: "Newly uploaded photos will be Public after saving. You can make any photo private with its button.", imageLimitReached: "You already have 24 photos. Delete unused photos below and save to free a slot before uploading more.", imageBatchLimit: "Only {count} photo slots are available. Select fewer photos and try again.", addContact: "Add contact", avatar: "Profile photo", removePhoto: "Remove photo", hero: "Header details", profile: "Profile", tabDescription: "This section's description", tags: "Tags, separated by commas", repo: "GitHub URL", live: "Project URL", icon: "Icon", style: "Theme", category: "Card subtitle", projectType: "Project type", projectTypeHint: "Enter a new type to add a filter; use the same name for projects in the same group.", addValue: "Add value", removeValue: "Remove value", birthDate: "Date of birth", type: "Contact type", url: "Optional URL", label: "Label", value: "Value", hint: "Hint", group: "Group", mark: "Mark", monogram: "Monogram", nickname: "Nickname", fullName: "Full name", location: "Location", intro: "Introduction", name: "Name", description: "Description" },
};
const v = (language: Language, key: string) => (labels[language][key] ?? key).replace(/600 KB/g, "1.5 MB");
const imageLabels = { vi: { category: "Phân loại ảnh", newCategory: "+ Tạo phân loại mới…", newCategoryName: "Tên phân loại mới", avatar: "Ảnh đại diện", invalid: "Nhập tên phân loại ảnh trước khi tải lên.", resolutionHint: "Nén tối đa 1,5 MiB · cạnh dài tối đa 2.000 px" }, en: { category: "Photo category", newCategory: "+ Create a category…", newCategoryName: "New category name", avatar: "Profile photo", invalid: "Enter an image category before uploading.", resolutionHint: "Compressed to 1.5 MiB max · 2,000 px long edge" } } satisfies Record<Language, Record<string, string>>;
const defaultImageCategories = ["Đi chơi", "Game", "Chưa phân loại", "Ảnh đại diện"];
const newId = () => crypto.randomUUID();
const iconOptions: readonly IconName[] = ["overview", "code", "projects", "person", "leaf", "style", "heart", "sun", "moon", "pin", "arrow", "spark", "check", "camera", "copy", "mail", "chat", "github", "eye", "eye-off", "close", "edit", "external", "music"];
const localized = () => ({ vi: "", en: "" });
const editable = (value: unknown = "", visibility: "public" | "private" = "public"): EditableField => ({ value, visibility });
const localizedField = () => editable(localized());
const tagList = (project: AdminContent["projects"][number]): { id: string; visibility: "public" | "private"; value: { vi: string; en?: string } }[] => Array.isArray(project.fields.tags?.value) ? project.fields.tags.value as { id: string; visibility: "public" | "private"; value: { vi: string; en?: string } }[] : [];
const tagText = (project: AdminContent["projects"][number], language: "vi" | "en") => tagList(project).map((tag) => tag.value?.[language] ?? "").join(", ");
function getLocalized(field?: EditableField) {
  const value = field?.value;
  return value && typeof value === "object" && "vi" in value ? value as { vi: string; en?: string } : { vi: "", en: "" };
}
function setSectionField(data: AdminContent, section: SectionKey, id: string, name: string, next: unknown): AdminContent {
  return { ...data, sections: { ...data.sections, [section]: { ...data.sections[section], fields: { ...data.sections[section].fields, [name]: next as EditableField } } } };
}
function setItemField(data: AdminContent, section: SectionKey, id: string, name: string, next: EditableField): AdminContent {
  const document = data.sections[section];
  const items = (document.items ?? []).map((item) => item.id === id ? { ...item, fields: { ...item.fields, [name]: next } } : item);
  return { ...data, sections: { ...data.sections, [section]: { ...document, items } } };
}
function VisibilityButton({ field, language, onChange }: { field: EditableField; language: Language; onChange: (field: EditableField) => void }) {
  const privateValue = field.visibility === "private";
  return <button type="button" className={`edit-visibility${privateValue ? " is-private" : ""}`} onClick={() => onChange({ ...field, visibility: privateValue ? "public" : "private" })} aria-pressed={privateValue}><span aria-hidden="true">{privateValue ? "⌑" : "◉"}</span>{v(language, privateValue ? "private" : "public")}</button>;
}
function TextInput({ label, value, onChange, multiline = false }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean }) {
  return <label className="editor-field"><span>{label}</span>{multiline ? <textarea className="text-input" value={value} rows={3} onChange={(event) => onChange(event.target.value)} /> : <input className="text-input" value={value} onChange={(event) => onChange(event.target.value)} />}</label>;
}
function ImageCategoryPicker({ language, images, value, onChange, newCategory, onNewCategoryChange }: { language: Language; images: AdminContent["images"]; value: string; onChange: (value: string) => void; newCategory: string; onNewCategoryChange: (value: string) => void }) {
  const categories = [...new Set([...defaultImageCategories, ...images.map((image) => image.category)])];
  return <>
    <label className="editor-field"><span>{imageLabels[language].category}</span><select className="text-input" value={value} onChange={(event) => onChange(event.target.value)}>
      {categories.map((category) => <option key={category} value={category}>{category}</option>)}
      <option value="__new_category__">{imageLabels[language].newCategory}</option>
    </select></label>
    {value === "__new_category__" && <TextInput label={imageLabels[language].newCategoryName} value={newCategory} onChange={onNewCategoryChange} />}
  </>;
}
function PlainEditor({ label, field, language, onChange }: { label: string; field?: EditableField; language: Language; onChange: (field: EditableField) => void }) {
  const current = field ?? editable();
  return <div className="editor-localized"><TextInput label={label} value={String(current.value ?? "")} onChange={(value) => onChange({ ...current, value })} /><VisibilityButton field={current} language={language} onChange={onChange} /></div>;
}
function LocalizedEditor({ label, field, language, onChange, multiline = false }: { label: string; field?: EditableField; language: Language; onChange: (field: EditableField) => void; multiline?: boolean }) {
  const current = field ?? localizedField();
  const value = getLocalized(current);
  return <div className="editor-localized"><div className="editor-field-languages"><TextInput label={`${label} · VI`} value={value.vi} multiline={multiline} onChange={(vi) => onChange({ ...current, value: { ...value, vi } })} /><TextInput label={`${label} · EN`} value={value.en ?? ""} multiline={multiline} onChange={(en) => onChange({ ...current, value: { ...value, en } })} /></div><VisibilityButton field={current} language={language} onChange={onChange} />{label === v(language, "projectType") && <small className="project-type-help">{v(language, "projectTypeHint")}</small>}</div>;
}
function HobbyValuesEditor({ field, language, onChange }: { field?: EditableField; language: Language; onChange: (field: EditableField) => void }) {
  const current = field ?? localizedField();
  const raw = current.value;
  const values = Array.isArray(raw)
    ? raw.map((entry) => entry && typeof entry === "object" && "vi" in entry ? entry as { vi: string; en?: string } : { vi: "", en: "" })
    : (() => { const legacy = getLocalized(current); return legacy.vi || legacy.en ? [legacy] : []; })();
  const update = (next: { vi: string; en?: string }[]) => onChange({ ...current, value: next });
  return <div className="editor-hobby-values">
    <div className="editor-item-toolbar"><strong>{v(language, "value")}</strong><VisibilityButton field={current} language={language} onChange={onChange} /></div>
    {values.map((value, index) => <div className="editor-hobby-value-row" key={index}>
      <TextInput label={`${v(language, "value")} ${index + 1} · VI`} value={value.vi} onChange={(vi) => update(values.map((row, rowIndex) => rowIndex === index ? { ...row, vi } : row))} />
      <TextInput label={`${v(language, "value")} ${index + 1} · EN`} value={value.en ?? ""} onChange={(en) => update(values.map((row, rowIndex) => rowIndex === index ? { ...row, en } : row))} />
      <button type="button" className="secondary-button danger-button" aria-label={v(language, "removeValue")} title={v(language, "removeValue")} onClick={() => update(values.filter((_, rowIndex) => rowIndex !== index))}>×</button>
    </div>)}
    <button type="button" className="secondary-button editor-add-value" onClick={() => update([...values, { vi: "", en: "" }])}>＋ {v(language, "addValue")}</button>
  </div>;
}
function BlankItem({ section, item, index, count, language, data, setData }: { section: SectionKey; item: EditableItem; index: number; count: number; language: Language; data: AdminContent; setData: Dispatch<SetStateAction<AdminContent>> }) {
  const fields = item.fields;
  const update = (name: string, field: EditableField) => setData((previous) => setItemField(previous, section, item.id, name, field));
  const move = (delta: number) => setData((previous) => {
    const doc = previous.sections[section]; const items = [...(doc.items ?? [])];
    const from = items.findIndex((row) => row.id === item.id); const to = from + delta;
    if (to < 0 || to >= items.length) return previous;
    [items[from], items[to]] = [items[to], items[from]];
    return { ...previous, sections: { ...previous.sections, [section]: { ...doc, items } } };
  });
  const contact = section === "contacts";
  const hobby = section === "hobbies";
  const ageCell = section === "overview" && (getLocalized(fields.label).vi === "Tuổi" || getLocalized(fields.label).en === "Age");
  return <article className="editor-item"><div className="editor-item-toolbar"><strong>{String(index + 1).padStart(2, "0")}</strong><VisibilityButton field={item.fields.value ?? item.fields.label ?? editable()} language={language} onChange={(field) => setData((previous) => {
    const doc = previous.sections[section]; const items = (doc.items ?? []).map((row) => row.id === item.id ? { ...row, visibility: field.visibility, fields: Object.fromEntries(Object.entries(row.fields).map(([name, value]) => [name, { ...value, visibility: field.visibility }])) } : row);
    return { ...previous, sections: { ...previous.sections, [section]: { ...doc, items } } };
  })} /><button type="button" className="secondary-button" disabled={!index} aria-label={v(language, "up")} onClick={() => move(-1)}>↑</button><button type="button" className="secondary-button" disabled={index === count - 1} aria-label={v(language, "down")} onClick={() => move(1)}>↓</button><button type="button" className="secondary-button danger-button" onClick={() => setData((previous) => { const doc = previous.sections[section]; return { ...previous, sections: { ...previous.sections, [section]: { ...doc, items: (doc.items ?? []).filter((row) => row.id !== item.id) } } }; })}>{v(language, "remove")}</button></div>
    <LocalizedEditor label={v(language, "label")} field={fields.label} language={language} onChange={(field) => update("label", field)} />
    {ageCell && <label className="editor-field"><span>{v(language, "birthDate")}</span><input className="text-input" type="date" max={todayDateInputValue()} value={String(fields.dateOfBirth?.value ?? "")} onChange={(event) => update("dateOfBirth", { ...editable("", fields.dateOfBirth?.visibility ?? item.visibility), ...fields.dateOfBirth, value: event.target.value })} /></label>}
    {hobby && <LocalizedEditor label={v(language, "hint")} field={fields.hint} language={language} onChange={(field) => update("hint", field)} />}
    {contact ? <TextInput label={v(language, "value")} value={String(fields.value?.value ?? "")} onChange={(value) => update("value", { ...fields.value ?? editable(), value })} /> : hobby || !ageCell ? <HobbyValuesEditor field={fields.value} language={language} onChange={(field) => update("value", field)} /> : <LocalizedEditor label={v(language, "value")} field={fields.value} language={language} onChange={(field) => update("value", field)} />}
    {contact && <><TextInput label={v(language, "type")} value={String(fields.type?.value ?? "")} onChange={(value) => update("type", { ...fields.type ?? editable(), value })} /><TextInput label={v(language, "url")} value={String(fields.url?.value ?? "")} onChange={(value) => update("url", { ...fields.url ?? editable(), value })} /><div className="editor-field-languages"><label className="editor-field"><span>{v(language, "icon")}</span><select className="text-input" value={String(fields.icon?.value ?? "chat")} onChange={(event) => update("icon", { ...fields.icon ?? editable("chat"), value: event.target.value })}>{iconOptions.map((name) => <option key={name} value={name}>{name}</option>)}</select></label><TextInput label={v(language, "mark")} value={String(fields.mark?.value ?? "")} onChange={(value) => update("mark", { ...fields.mark ?? editable(), value })} /></div></>}
  </article>;
}
function ProjectEditors({ language, data, setData }: { language: Language; data: AdminContent; setData: Dispatch<SetStateAction<AdminContent>> }) {
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const update = (id: string, name: string, field: EditableField) => setData((previous) => ({ ...previous, projects: previous.projects.map((project) => project.id === id ? { ...project, fields: { ...project.fields, [name]: field } } : project) }));
  const add = () => setData((previous) => ({ ...previous, projects: [...previous.projects, { id: newId(), position: previous.projects.length, visibility: "public", fields: { name: localizedField(), type: editable({ vi: "Lập trình", en: "Coding" }), category: localizedField(), description: localizedField(), tags: editable([]), repoUrl: editable(""), liveUrl: editable(""), style: editable("neutral"), icon: editable("projects") } }] }));
  return <div className="editor-section"><div className="editor-section-title"><h3>{v(language, "project")}</h3><button className="secondary-button" onClick={add}>＋ {v(language, "addProject")}</button></div>{data.projects.map((project, index) => <article className="editor-item" key={project.id}><div className="editor-item-toolbar"><strong>{String(index + 1).padStart(2, "0")}</strong><VisibilityButton field={project.fields.name} language={language} onChange={(field) => setData((previous) => ({ ...previous, projects: previous.projects.map((row) => row.id === project.id ? { ...row, visibility: field.visibility } : row) }))} /><button className="secondary-button" disabled={!index} onClick={() => setData((previous) => { const projects = [...previous.projects]; [projects[index - 1], projects[index]] = [projects[index], projects[index - 1]]; return { ...previous, projects }; })} aria-label={v(language, "up")}>↑</button><button className="secondary-button" disabled={index === data.projects.length - 1} onClick={() => setData((previous) => { const projects = [...previous.projects]; [projects[index + 1], projects[index]] = [projects[index], projects[index + 1]]; return { ...previous, projects }; })} aria-label={v(language, "down")}>↓</button><button className="secondary-button danger-button" onClick={() => setConfirmDelete(project.id)}>{v(language, "remove")}</button></div>
    {confirmDelete === project.id && <div className="editor-delete-confirm" role="group"><span>{language === "vi" ? "Xóa dự án này?" : "Delete this project?"}</span><button className="secondary-button" onClick={() => setConfirmDelete(null)}>{language === "vi" ? "Giữ lại" : "Keep"}</button><button className="secondary-button danger-button" onClick={() => { setData((previous) => ({ ...previous, projects: previous.projects.filter((row) => row.id !== project.id) })); setConfirmDelete(null); }}>{v(language, "remove")}</button></div>}
    {(["name", "type", "category", "description"] as const).map((name) => <LocalizedEditor key={name} label={v(language, name === "type" ? "projectType" : name)} field={project.fields[name]} language={language} multiline={name === "description"} onChange={(field) => update(project.id, name, field)} />)}
    <div className="editor-localized"><div className="editor-field-languages">{(["vi", "en"] as const).map((tagLanguage) => <TextInput key={tagLanguage} label={`${v(language, "tags")} · ${tagLanguage.toUpperCase()}`} value={tagText(project, tagLanguage)} onChange={(value) => { const old = tagList(project); const nextTags = value.split(",").map((tag, i) => ({ id: old[i]?.id ?? `${project.id}-tag-${i}`, visibility: old[i]?.visibility ?? "public" as const, value: { vi: old[i]?.value?.vi ?? "", en: old[i]?.value?.en ?? "", [tagLanguage]: tag.trim() } })).filter((tag) => tag.value[tagLanguage]); update(project.id, "tags", { ...project.fields.tags, value: nextTags }); }} />)}</div><VisibilityButton field={project.fields.tags} language={language} onChange={(field) => update(project.id, "tags", field)} /></div>
    <div className="editor-item-toolbar">{tagList(project).map((tag, tagIndex) => <VisibilityButton key={tag.id} field={{ value: tag.value, visibility: tag.visibility }} language={language} onChange={(field) => update(project.id, "tags", { ...project.fields.tags, value: tagList(project).map((row, index) => index === tagIndex ? { ...row, visibility: field.visibility } : row) })} />)}</div>
    <div className="editor-field-languages"><PlainEditor label={v(language, "repo")} field={project.fields.repoUrl} language={language} onChange={(field) => update(project.id, "repoUrl", field)} /><PlainEditor label={v(language, "live")} field={project.fields.liveUrl} language={language} onChange={(field) => update(project.id, "liveUrl", field)} /></div>
    <div className="editor-field-languages"><div className="editor-localized"><label className="editor-field"><span>{v(language, "style")}</span><select className="text-input" value={String(project.fields.style.value)} onChange={(event) => update(project.id, "style", { ...project.fields.style, value: event.target.value })}><option value="sage">Sage</option><option value="music">Music</option><option value="clinic">Clinic</option><option value="neutral">Neutral</option></select></label><VisibilityButton field={project.fields.style} language={language} onChange={(field) => update(project.id, "style", field)} /></div><div className="editor-localized"><label className="editor-field"><span>{v(language, "icon")}</span><select className="text-input" value={String(project.fields.icon.value)} onChange={(event) => update(project.id, "icon", { ...project.fields.icon, value: event.target.value })}>{iconOptions.map((name) => <option key={name} value={name}>{name}</option>)}</select></label><VisibilityButton field={project.fields.icon} language={language} onChange={(field) => update(project.id, "icon", field)} /></div></div>
  </article>)}</div>;
}
function SkillsEditor({ language, data, setData }: { language: Language; data: AdminContent; setData: Dispatch<SetStateAction<AdminContent>> }) {
  const skills = data.sections.skills;
  const updateGroup = (groupId: string, callback: (group: EditableItem) => EditableItem) => setData((previous) => ({ ...previous, sections: { ...previous.sections, skills: { ...previous.sections.skills, items: (previous.sections.skills.items ?? []).map((group) => group.id === groupId ? callback(group) : group) } } }));
  const addGroup = () => setData((previous) => ({ ...previous, sections: { ...previous.sections, skills: { ...previous.sections.skills, items: [...(previous.sections.skills.items ?? []), { id: newId(), visibility: "public", fields: { label: localizedField() }, items: [] }] } } }));
  return <div className="editor-section"><div className="editor-section-title"><h3>{v(language, "edit")}</h3><button className="secondary-button" onClick={addGroup}>＋ {v(language, "addGroup")}</button></div>
    {(skills.items ?? []).map((group, index) => <article className="editor-item" key={group.id}>
      <div className="editor-item-toolbar"><strong>{String(index + 1).padStart(2, "0")}</strong><VisibilityButton field={{ value: "", visibility: group.visibility }} language={language} onChange={(field) => updateGroup(group.id, (item) => ({ ...item, visibility: field.visibility }))} /><button className="secondary-button danger-button" onClick={() => setData((previous) => ({ ...previous, sections: { ...previous.sections, skills: { ...previous.sections.skills, items: (previous.sections.skills.items ?? []).filter((item) => item.id !== group.id) } } }))}>{v(language, "remove")}</button></div>
      <LocalizedEditor label={v(language, "group")} field={group.fields.label} language={language} onChange={(field) => updateGroup(group.id, (item) => ({ ...item, fields: { ...item.fields, label: field } }))} />
      <div className="editor-skill-chips">{(group.items ?? []).map((chip) => <div className="editor-chip-row" key={chip.id}>
        {(["vi", "en"] as const).map((lang) => <input key={lang} aria-label={`${lang} skill`} className="text-input" value={String((chip.fields.value.value as { vi?: string; en?: string })?.[lang] ?? "")} onChange={(event) => updateGroup(group.id, (item) => ({ ...item, items: (item.items ?? []).map((tag) => tag.id === chip.id ? { ...tag, fields: { ...tag.fields, value: { ...tag.fields.value, value: { ...(tag.fields.value.value as object), [lang]: event.target.value } } } } : tag) }))} />)}
        <VisibilityButton field={{ value: "", visibility: chip.visibility }} language={language} onChange={(field) => updateGroup(group.id, (item) => ({ ...item, items: (item.items ?? []).map((tag) => tag.id === chip.id ? { ...tag, visibility: field.visibility } : tag) }))} /><button className="secondary-button danger-button" onClick={() => updateGroup(group.id, (item) => ({ ...item, items: (item.items ?? []).filter((tag) => tag.id !== chip.id) }))}>×</button>
      </div>)}<button className="secondary-button" onClick={() => updateGroup(group.id, (item) => ({ ...item, items: [...(item.items ?? []), { id: newId(), visibility: "public", fields: { value: localizedField() } }] }))}>＋ {v(language, "addChip")}</button></div>
    </article>)}
  </div>;
}

export function ProfileEditor({ activeTab, language, data, setData, onUpload, onImageError }: { activeTab: string; language: Language; data: AdminContent; setData: Dispatch<SetStateAction<AdminContent>>; onUpload: (files: File[], category: string, replaceId?: string) => Promise<void>; onImageError: (url: string) => void }) {
  const words = labels[language];
  const hero = data.sections.hero.fields ?? {};
  const photo = String(hero.photo?.value ?? "");
  const descriptionName = `tabDescription_${activeTab}`;
  const section = sectionForTab[activeTab];
  const document = section ? data.sections[section] : undefined;
  const [draggingImages, setDraggingImages] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Đi chơi");
  const [newCategory, setNewCategory] = useState("");
  const publicImageCount = data.images.filter((image) => image.visibility === "public").length;
  const privateImageCount = data.images.length - publicImageCount;
  const imageCounts = v(language, "imageCounts").replace("{public}", String(publicImageCount)).replace("{private}", String(privateImageCount));
  const addItem = () => setData((previous) => {
    const doc = previous.sections[section]; const fields: Record<string, EditableField> = { label: localizedField(), value: localizedField() };
    if (section === "hobbies") fields.hint = localizedField();
    if (section === "contacts") Object.assign(fields, { type: editable(""), url: editable(""), icon: editable("chat"), mark: editable("") });
    return { ...previous, sections: { ...previous.sections, [section]: { ...doc, items: [...(doc.items ?? []), { id: newId(), visibility: section === "health" ? "private" : "public", fields } as EditableItem] } } };
  });
  const uploadFiles = async (files: File[], category: string, replaceId?: string) => {
    const images = files.filter((file) => file.type.startsWith("image/"));
    if (!images.length) return;
    if (!category.trim()) { setUploadError(imageLabels[language].invalid); return; }
    const replacesExisting = Boolean(replaceId && data.images.some((image) => image.id === replaceId));
    const availableSlots = Math.max(0, MAX_IMAGES - data.images.length + Number(replacesExisting));
    if (availableSlots === 0) { setUploadError(v(language, "imageLimitReached").replace("24", String(MAX_IMAGES))); return; }
    if (images.length > availableSlots) { setUploadError(v(language, "imageBatchLimit").replace("{count}", String(availableSlots))); return; }
    setUploadError("");
    setUploadingImages(true);
    try { await onUpload(images, category.trim(), replaceId); }
    finally { setUploadingImages(false); }
  };
  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; const replaceId = photo.match(/^\/api\/images\/([A-Za-z0-9_-]{1,80})$/)?.[1]; if (file) await uploadFiles([file], imageLabels[language].avatar, replaceId); event.target.value = ""; };
  const uploadGallery = async (event: React.ChangeEvent<HTMLInputElement>) => { const category = selectedCategory === "__new_category__" ? newCategory : selectedCategory; await uploadFiles(Array.from(event.target.files ?? []), category); event.target.value = ""; };
  const dropGallery = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDraggingImages(false);
    const category = selectedCategory === "__new_category__" ? newCategory : selectedCategory;
    void uploadFiles(Array.from(event.dataTransfer.files), category);
  };
  const clearPrivateImages = () => {
    if (!privateImageCount) return;
    const confirmation = v(language, "confirmClearPrivate").replace("{count}", String(privateImageCount));
    if (!window.confirm(confirmation)) return;
    setData((previous) => ({ ...previous, images: previous.images.filter((image) => image.visibility === "public") }));
    setUploadError("");
  };
  return <aside className="editor-panel"><div className="editor-heading"><div><span className="eyebrow">{words.edit}</span><p>{words.saveHint}</p></div><Icon name="edit" size={20} /></div>
    {activeTab === "tong-quan" && <div className="editor-section"><div className="editor-section-title"><h3>{words.hero}</h3></div>{(["nickname", "fullName", "location", "intro"] as const).map((name) => <LocalizedEditor key={name} label={v(language, name)} field={hero[name]} language={language} multiline={name === "intro"} onChange={(field) => setData((previous) => setSectionField(previous, "hero", "", name, field))} />)}<PlainEditor label={v(language, "monogram")} field={hero.monogram} language={language} onChange={(field) => setData((previous) => setSectionField(previous, "hero", "", "monogram", field))} /><p className="editor-field"><span>{words.avatar}</span>{photo && <img className="editor-avatar-preview" src={photo.startsWith("/api/images/") ? photo.replace("/api/images/", "/api/admin/images/") : photo} alt="" />}<label className="upload-option">{words.upload}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadAvatar} /></label><VisibilityButton field={hero.photo ?? editable()} language={language} onChange={(field) => setData((previous) => { const id = String(field.value ?? "").match(/^\/api\/images\/([^/?#]+)/)?.[1]; return { ...setSectionField(previous, "hero", "", "photo", field), images: previous.images.map((image) => image.id === id ? { ...image, visibility: field.visibility } : image) }; })} /><button className="secondary-button" onClick={() => setData((previous) => setSectionField(previous, "hero", "", "photo", { ...hero.photo ?? editable(), value: "" }))}>{words.removePhoto}</button></p></div>}
    {activeTab === "ky-nang" && <SkillsEditor language={language} data={data} setData={setData} />}
    {document && section !== "skills" && <div className="editor-section"><div className="editor-section-title"><h3>{words.edit}</h3><button className="secondary-button" onClick={addItem}>＋ {section === "contacts" ? words.addContact : words.add}</button></div>{(document.items ?? []).map((item, index, rows) => <BlankItem key={item.id} section={section} item={item} index={index} count={rows.length} language={language} data={data} setData={setData} />)}</div>}
    {activeTab === "du-an" && <ProjectEditors language={language} data={data} setData={setData} />}
    {activeTab === "anh" && <div className="editor-section"><div className="editor-section-title"><div><h3>{words.gallery} ({data.images.length}/{MAX_IMAGES})</h3><small className="editor-image-hint">{imageCounts}</small></div><ImageCategoryPicker language={language} images={data.images} value={selectedCategory} onChange={setSelectedCategory} newCategory={newCategory} onNewCategoryChange={setNewCategory} />{privateImageCount > 0 && <button type="button" className="secondary-button danger-button" onClick={clearPrivateImages}>{words.clearPrivateImages.replace("{count}", String(privateImageCount))}</button>}</div><div className={`editor-image-dropzone${draggingImages ? " is-dragging" : ""}`} onDragEnter={(event) => { event.preventDefault(); setDraggingImages(true); }} onDragOver={(event) => { event.preventDefault(); setDraggingImages(true); }} onDragLeave={(event) => { event.preventDefault(); if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDraggingImages(false); }} onDrop={dropGallery} aria-busy={uploadingImages}><span>{uploadingImages ? words.uploading : words.dropImages}</span><label className="upload-option">＋ {words.upload}<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={uploadGallery} disabled={uploadingImages} /></label></div>{(uploadError || data.images.length >= MAX_IMAGES) && <small className="editor-image-error" role="alert">{uploadError || words.imageLimitReached.replace("24", String(MAX_IMAGES))}</small>}<small className="editor-image-hint">{imageLabels[language].resolutionHint}</small><small className="editor-image-hint">{words.galleryPrivateHint}</small>{data.images.map((image, index) => <article className="editor-item editor-image-item" key={image.id}><img src={`/api/admin/images/${encodeURIComponent(image.id)}`} alt="" onError={(event) => { event.currentTarget.style.visibility = "hidden"; onImageError(event.currentTarget.src); }} /><label className="editor-field"><span>{imageLabels[language].category}</span><select className="text-input" value={image.category} onChange={(event) => setData((previous) => ({ ...previous, images: previous.images.map((row) => row.id === image.id ? { ...row, category: event.target.value } : row) }))}>{Array.from(new Set([...defaultImageCategories, ...data.images.map((row) => row.category)])).map((category) => <option key={category} value={category}>{category}</option>)}</select></label><VisibilityButton field={{ value: "", visibility: image.visibility }} language={language} onChange={(field) => setData((previous) => ({ ...previous, images: previous.images.map((row) => row.id === image.id ? { ...row, visibility: field.visibility } : row) }))} /><div className="editor-item-toolbar"><button className="secondary-button" disabled={!index} onClick={() => setData((previous) => { const images = [...previous.images]; [images[index - 1], images[index]] = [images[index], images[index - 1]]; return { ...previous, images }; })}>↑</button><button className="secondary-button" disabled={index === data.images.length - 1} onClick={() => setData((previous) => { const images = [...previous.images]; [images[index + 1], images[index]] = [images[index], images[index + 1]]; return { ...previous, images }; })}>↓</button><button className="secondary-button danger-button" onClick={() => setData((previous) => ({ ...previous, images: previous.images.filter((row) => row.id !== image.id) }))}>{words.remove}</button></div></article>)}</div>}
    {hero[descriptionName] && <div className="editor-section editor-current-description"><div className="editor-section-title"><h3>{words.tabDescription}</h3></div><LocalizedEditor label={words.tabDescription} field={hero[descriptionName]} language={language} multiline onChange={(field) => setData((previous) => setSectionField(previous, "hero", "", descriptionName, field))} /></div>}
  </aside>;
}
