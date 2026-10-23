import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

import {
  GENDERS,
  formatDateTime,
  fromDatetimeInput,
  toDatetimeInput,
  type PersonRow,
} from "./data"

interface RecordFormState {
  name: string
  account: string
  phone: string
  gender: "男" | "女"
  /** datetime-local 控件值格式 "YYYY-MM-DDTHH:mm:ss" */
  createdAt: string
  email: string
  company: string
}

const emptyForm = (): RecordFormState => ({
  name: "",
  account: "",
  phone: "",
  gender: "男",
  createdAt: toDatetimeInput(formatDateTime(new Date())),
  email: "",
  company: "",
})

const rowToForm = (row: PersonRow): RecordFormState => ({
  name: row.name,
  account: row.account,
  phone: row.phone,
  gender: row.gender,
  createdAt: toDatetimeInput(row.createdAt),
  email: row.email,
  company: row.company,
})

/** 文本字段配置：性别（下拉）与时间（日期时间控件）单独渲染 */
const TEXT_FIELDS: {
  key: "name" | "account" | "phone" | "email" | "company"
  label: string
  required?: boolean
  type?: string
  placeholder?: string
}[] = [
  { key: "name", label: "名称", required: true },
  { key: "account", label: "账号", required: true },
  { key: "phone", label: "手机", required: true, placeholder: "11 位手机号" },
  { key: "email", label: "邮箱", type: "email" },
  { key: "company", label: "公司" },
]

/** 表单主体：独立组件 + key，每次打开（或切换目标行）都重置为初始值 */
function RecordForm({
  row,
  onClose,
  onSubmit,
}: {
  row: PersonRow | null
  onClose: () => void
  onSubmit: (row: PersonRow) => void
}) {
  const [form, setForm] = useState<RecordFormState>(() =>
    row ? rowToForm(row) : emptyForm()
  )

  const set = (patch: Partial<RecordFormState>) =>
    setForm((prev) => ({ ...prev, ...patch }))

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!form.name.trim() || !form.account.trim() || !form.phone.trim()) return
    onSubmit({
      id: row ? row.id : crypto.randomUUID(),
      name: form.name.trim(),
      account: form.account.trim(),
      phone: form.phone.trim(),
      gender: form.gender,
      createdAt: fromDatetimeInput(form.createdAt),
      email: form.email.trim(),
      company: form.company.trim(),
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4"
    >
      {TEXT_FIELDS.slice(0, 3).map((f) => (
        <div key={f.key} className="grid gap-2">
          <label htmlFor={`st-${f.key}`} className="text-sm font-medium">
            {f.label}
            {f.required && <span className="ml-0.5 text-destructive">*</span>}
          </label>
          <Input
            id={`st-${f.key}`}
            required={f.required}
            placeholder={f.placeholder}
            value={form[f.key]}
            onChange={(e) => set({ [f.key]: e.target.value })}
          />
        </div>
      ))}

      <div className="grid gap-2">
        <span className="text-sm font-medium">性别</span>
        <Select
          value={form.gender}
          onValueChange={(v) => set({ gender: v as "男" | "女" })}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {GENDERS.map((g) => (
              <SelectItem key={g} value={g}>
                {g}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <label htmlFor="st-createdAt" className="text-sm font-medium">
          时间
        </label>
        <Input
          id="st-createdAt"
          type="datetime-local"
          step={1}
          value={form.createdAt}
          onChange={(e) => set({ createdAt: e.target.value })}
        />
      </div>

      {TEXT_FIELDS.slice(3).map((f) => (
        <div key={f.key} className="grid gap-2">
          <label htmlFor={`st-${f.key}`} className="text-sm font-medium">
            {f.label}
          </label>
          <Input
            id={`st-${f.key}`}
            type={f.type}
            placeholder={f.placeholder}
            value={form[f.key]}
            onChange={(e) => set({ [f.key]: e.target.value })}
          />
        </div>
      ))}

      <SheetFooter className="mt-auto flex-row justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          取消
        </Button>
        <Button type="submit">保存</Button>
      </SheetFooter>
    </form>
  )
}

/** 新增 / 编辑共用的右抽屉：编辑所有属性，性别为下拉框 */
export function RecordDrawer({
  open,
  row,
  onClose,
  onSubmit,
}: {
  open: boolean
  /** null 表示新增，否则为正在编辑的行 */
  row: PersonRow | null
  onClose: () => void
  onSubmit: (row: PersonRow) => void
}) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{row ? "编辑记录" : "新增记录"}</SheetTitle>
          <SheetDescription>
            {row ? "修改后保存立即生效。" : "填写以下字段，保存后插入列表最前。"}
          </SheetDescription>
        </SheetHeader>
        {/* key 保证每次打开（含切换编辑目标）都拿到全新表单 */}
        {open && (
          <RecordForm key={row?.id ?? "create"} row={row} onClose={onClose} onSubmit={onSubmit} />
        )}
      </SheetContent>
    </Sheet>
  )
}
