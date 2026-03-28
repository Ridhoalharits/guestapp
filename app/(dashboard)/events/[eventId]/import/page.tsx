"use client"

import { useRef, useState } from "react"
import { useParams } from "next/navigation"
import Papa from "papaparse"
import type { CsvGuestRow } from "@/lib/types"
import { importGuests } from "@/lib/actions"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const REQUIRED_COLUMNS = ["nama", "alamat", "instansiKeluarga", "relasi"]

interface ImportResult {
  inserted: number
  errors: string[]
}

export default function ImportPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const fileRef = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<CsvGuestRow[]>([])
  const [invalidRows, setInvalidRows] = useState<number[]>([])
  const [columnError, setColumnError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setResult(null)
    setColumnError(null)
    setFileName(file.name)

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete(results) {
        const headers = results.meta.fields ?? []
        const missing = REQUIRED_COLUMNS.filter((col) => !headers.includes(col))

        if (missing.length > 0) {
          setColumnError(`Missing required columns: ${missing.join(", ")}`)
          setRows([])
          return
        }

        const parsed: CsvGuestRow[] = []
        const invalid: number[] = []

        results.data.forEach((row, i) => {
          const guest: CsvGuestRow = {
            nama: (row.nama ?? "").trim(),
            alamat: (row.alamat ?? "").trim(),
            instansiKeluarga: (row.instansiKeluarga ?? "").trim(),
            relasi: (row.relasi ?? "").trim(),
            guestCategory: (row.guestCategory ?? "").trim() || undefined,
          }

          if (!guest.nama || !guest.alamat || !guest.instansiKeluarga) {
            invalid.push(i)
          }

          parsed.push(guest)
        })

        setRows(parsed)
        setInvalidRows(invalid)
      },
    })
  }

  async function handleImport() {
    const validRows = rows.filter((_, i) => !invalidRows.includes(i))
    if (validRows.length === 0) return

    setImporting(true)
    try {
      const res = await importGuests(eventId, validRows)
      setResult(res)
      setRows([])
      setInvalidRows([])
      setFileName(null)
      if (fileRef.current) fileRef.current.value = ""
    } finally {
      setImporting(false)
    }
  }

  function reset() {
    setRows([])
    setInvalidRows([])
    setColumnError(null)
    setResult(null)
    setFileName(null)
    if (fileRef.current) fileRef.current.value = ""
  }

  const validCount = rows.length - invalidRows.length

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-bold">Import CSV</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload a CSV file with columns: <code className="text-xs bg-gray-100 px-1 rounded">nama</code>,{" "}
          <code className="text-xs bg-gray-100 px-1 rounded">alamat</code>,{" "}
          <code className="text-xs bg-gray-100 px-1 rounded">instansiKeluarga</code>,{" "}
          <code className="text-xs bg-gray-100 px-1 rounded">relasi</code>,{" "}
          <code className="text-xs bg-gray-100 px-1 rounded">guestCategory</code> (optional)
        </p>
      </div>

      {/* Result banner */}
      {result && (
        <div className={`px-4 py-3 rounded-md text-sm border ${
          result.errors.length > 0
            ? "bg-yellow-50 border-yellow-200 text-yellow-800"
            : "bg-green-50 border-green-200 text-green-800"
        }`}>
          <p className="font-medium">
            Import complete: {result.inserted} guest{result.inserted !== 1 ? "s" : ""} imported.
          </p>
          {result.errors.length > 0 && (
            <ul className="mt-2 list-disc list-inside">
              {result.errors.map((err, i) => <li key={i}>{err}</li>)}
            </ul>
          )}
        </div>
      )}

      {/* File input */}
      <div className="flex items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="text-sm file:mr-3 file:py-2 file:px-4 file:rounded-md file:border file:border-gray-200 file:text-sm file:font-medium file:bg-white file:text-gray-700 hover:file:bg-gray-50"
        />
        {(rows.length > 0 || columnError) && (
          <Button variant="outline" size="sm" onClick={reset}>Clear</Button>
        )}
      </div>

      {/* Column error */}
      {columnError && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 text-red-800 rounded-md text-sm">
          {columnError}
        </div>
      )}

      {/* Preview */}
      {rows.length > 0 && (
        <>
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted-foreground">
              {fileName}: {rows.length} row{rows.length !== 1 ? "s" : ""} parsed
            </p>
            {invalidRows.length > 0 && (
              <Badge variant="destructive" className="text-xs">
                {invalidRows.length} invalid
              </Badge>
            )}
            <Badge variant="default" className="text-xs">
              {validCount} ready to import
            </Badge>
          </div>

          <div className="rounded-md border max-h-96 overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">#</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Alamat</TableHead>
                  <TableHead>Instansi/Keluarga</TableHead>
                  <TableHead>Relasi</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="w-16">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice(0, 50).map((row, i) => {
                  const isInvalid = invalidRows.includes(i)
                  return (
                    <TableRow key={i} className={isInvalid ? "bg-red-50" : ""}>
                      <TableCell className="text-xs text-muted-foreground">{i + 1}</TableCell>
                      <TableCell className={!row.nama ? "text-red-500 italic" : ""}>
                        {row.nama || "empty"}
                      </TableCell>
                      <TableCell className={!row.alamat ? "text-red-500 italic" : ""}>
                        {row.alamat || "empty"}
                      </TableCell>
                      <TableCell className={!row.instansiKeluarga ? "text-red-500 italic" : ""}>
                        {row.instansiKeluarga || "empty"}
                      </TableCell>
                      <TableCell>{row.relasi}</TableCell>
                      <TableCell>{row.guestCategory || "Non-VIP"}</TableCell>
                      <TableCell>
                        <Badge variant={isInvalid ? "destructive" : "secondary"} className="text-xs">
                          {isInvalid ? "Skip" : "OK"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
                {rows.length > 50 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground text-sm py-3">
                      ... and {rows.length - 50} more rows
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <Button onClick={handleImport} disabled={importing || validCount === 0}>
            {importing ? "Importing..." : `Import ${validCount} Guest${validCount !== 1 ? "s" : ""}`}
          </Button>
        </>
      )}
    </div>
  )
}
