import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import {
  LayoutDashboard,
  Upload,
  AlertTriangle,
  FileText,
  TrendingUp,
  CheckCircle,
  XCircle,
  Clock,
  FileUp,
  Play,
  Download,
  Filter,
  Search,
  ChevronRight,
  AlertCircle,
  Loader2
} from 'lucide-react'

// Agent IDs from workflow
const AGENT_IDS = {
  reconciliation_coordinator: "6965a0cc53963ad1e1151725",
  internal_trade_analyzer: "6965a07cee6d749fb303d731",
  external_confirmation_matcher: "6965a09153963ad1e1151724",
  rules_tolerance_agent: "6965a0b0ee6d749fb303d735",
  audit_report_agent: "6965a0f053963ad1e115172f"
}

// TypeScript interfaces from ACTUAL test responses
interface ReconciliationSummary {
  total_internal_trades: number
  total_external_confirmations: number
  matched_trades: number
  unmatched_trades: number
  breaks_identified: number
}

interface BreakItem {
  exception_group: string
  count?: number
  description: string
}

interface BreakAnalysis {
  critical_breaks: BreakItem[]
  high_priority_breaks: BreakItem[]
  medium_priority_breaks: BreakItem[]
  low_priority_breaks: BreakItem[]
}

interface ReconciliationResult {
  reconciliation_summary: ReconciliationSummary
  break_analysis: BreakAnalysis
  exception_recommendations: string[]
  data_quality_summary: string
  compliance_status: string
  summary: string
}

interface AuditReportResult {
  report_id: string
  report_type: string
  executive_summary: {
    total_trades_processed: number
    total_breaks_identified: number
    critical_issues: number
    compliance_status: string
  }
  break_summary: {
    by_severity: {
      critical: number
      high: number
      medium: number
      low: number
    }
    by_type: Array<{
      type: string
      count: number
      severity: string
    }>
  }
  resolution_actions: Array<{
    issue: string
    severity: string
    action: string
  }>
  audit_trail: Array<{
    timestamp: string
    user: string
    action: string
  }>
  compliance_notes: string
  recommendations: string[]
  report_generated_at: string
  summary: string
}

type ActiveScreen = 'dashboard' | 'reconciliation' | 'exceptions' | 'reports'

// Sample data for initial dashboard state
const SAMPLE_RECENT_RECONCILIATIONS = [
  { id: 'REC-001', date: '2026-01-13', trades: 2847, matchRate: 93.8, status: 'completed', breaks: 58 },
  { id: 'REC-002', date: '2026-01-12', trades: 3102, matchRate: 95.2, status: 'completed', breaks: 42 },
  { id: 'REC-003', date: '2026-01-11', trades: 2654, matchRate: 91.5, status: 'completed', breaks: 73 },
]

const SAMPLE_EXCEPTIONS = [
  { id: 'EX-001', tradeId: 'FX-2025-001', counterparty: 'Goldman Sachs', breakType: 'Price Variance', variance: 0.05, severity: 'low' as const },
  { id: 'EX-002', tradeId: 'FX-2025-015', counterparty: 'JP Morgan', breakType: 'Settlement Discrepancy', variance: 1500.00, severity: 'critical' as const },
  { id: 'EX-003', tradeId: 'EQ-2025-042', counterparty: 'Deutsche Bank', breakType: 'Quantity Mismatch', variance: 250, severity: 'high' as const },
  { id: 'EX-004', tradeId: 'BD-2025-088', counterparty: 'Morgan Stanley', breakType: 'Missing Confirmation', variance: 0, severity: 'medium' as const },
]

// Severity badge component
function SeverityBadge({ severity }: { severity: 'critical' | 'high' | 'medium' | 'low' }) {
  const colors = {
    critical: 'bg-red-500 text-white',
    high: 'bg-orange-500 text-white',
    medium: 'bg-amber-500 text-white',
    low: 'bg-emerald-500 text-white'
  }

  return (
    <Badge className={colors[severity]}>
      {severity.toUpperCase()}
    </Badge>
  )
}

// Dashboard Screen Component
function DashboardScreen({ onNavigate }: { onNavigate: (screen: ActiveScreen) => void }) {
  const totalTrades = 8603
  const matchRate = 93.5
  const openBreaks = 173
  const criticalAlerts = 8

  return (
    <div className="space-y-6">
      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Trades Processed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{totalTrades.toLocaleString()}</div>
            <p className="text-xs text-gray-500 mt-1">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Match Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-600">{matchRate}%</div>
            <p className="text-xs text-gray-500 mt-1 flex items-center">
              <TrendingUp className="w-3 h-3 mr-1" />
              +2.3% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Open Breaks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{openBreaks}</div>
            <p className="text-xs text-gray-500 mt-1">Requires attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Critical Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{criticalAlerts}</div>
            <p className="text-xs text-gray-500 mt-1">Immediate action needed</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Reconciliations */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-gray-900">Recent Reconciliations</CardTitle>
            <CardDescription>Last 3 reconciliation runs</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Trades</TableHead>
                  <TableHead>Match Rate</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {SAMPLE_RECENT_RECONCILIATIONS.map((rec) => (
                  <TableRow key={rec.id}>
                    <TableCell className="font-medium text-gray-900">{rec.id}</TableCell>
                    <TableCell className="text-gray-700">{rec.date}</TableCell>
                    <TableCell className="text-gray-700">{rec.trades.toLocaleString()}</TableCell>
                    <TableCell className="text-gray-700">{rec.matchRate}%</TableCell>
                    <TableCell>
                      <Badge className="bg-emerald-500 text-white">
                        {rec.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Pending Exceptions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-gray-900">Pending Exceptions</CardTitle>
            <CardDescription>High priority breaks requiring review</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px]">
              <div className="space-y-3">
                {SAMPLE_EXCEPTIONS.filter(ex => ex.severity === 'critical' || ex.severity === 'high').map((exception) => (
                  <div key={exception.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900">{exception.tradeId}</span>
                        <SeverityBadge severity={exception.severity} />
                      </div>
                      <p className="text-sm text-gray-600">{exception.breakType}</p>
                      <p className="text-xs text-gray-500">{exception.counterparty}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onNavigate('exceptions')}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Action Button */}
      <div className="flex justify-center">
        <Button
          size="lg"
          className="bg-blue-900 hover:bg-blue-800 text-white"
          onClick={() => onNavigate('reconciliation')}
        >
          <Upload className="w-5 h-5 mr-2" />
          New Reconciliation
        </Button>
      </div>
    </div>
  )
}

// Reconciliation Screen Component
function ReconciliationScreen() {
  const [internalFile, setInternalFile] = useState<File | null>(null)
  const [externalFile, setExternalFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ReconciliationResult | null>(null)

  const handleFileUpload = (type: 'internal' | 'external', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (type === 'internal') {
        setInternalFile(file)
      } else {
        setExternalFile(file)
      }
    }
  }

  const runReconciliation = async () => {
    if (!internalFile || !externalFile) {
      return
    }

    setLoading(true)
    try {
      const message = `Reconcile uploaded trades: Internal file has ${internalFile.name} with trades. External confirmations file has ${externalFile.name}. Identify matches and breaks, classify by severity, provide recommendations.`

      const response = await callAIAgent(
        message,
        AGENT_IDS.reconciliation_coordinator,
        { user_id: 'user_reconciliation_analyst' }
      )

      if (response.success && response.response.status === 'success') {
        setResult(response.response.result as ReconciliationResult)
      }
    } catch (error) {
      console.error('Reconciliation error:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl text-gray-900">Upload Trade Files</CardTitle>
          <CardDescription>Upload internal trades and external confirmations for reconciliation</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Internal Trades Upload */}
            <div>
              <Label className="text-gray-900 mb-2 block">Internal Trades (CSV/XLSX)</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
                <FileUp className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                <p className="text-sm text-gray-600 mb-3">
                  {internalFile ? internalFile.name : 'Drag and drop or click to upload'}
                </p>
                <Input
                  type="file"
                  accept=".csv,.xlsx"
                  onChange={(e) => handleFileUpload('internal', e)}
                  className="max-w-xs mx-auto"
                />
                {internalFile && (
                  <div className="mt-3 flex items-center justify-center text-sm text-emerald-600">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    File uploaded
                  </div>
                )}
              </div>
            </div>

            {/* External Confirmations Upload */}
            <div>
              <Label className="text-gray-900 mb-2 block">External Confirmations (CSV/XLSX)</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
                <FileUp className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                <p className="text-sm text-gray-600 mb-3">
                  {externalFile ? externalFile.name : 'Drag and drop or click to upload'}
                </p>
                <Input
                  type="file"
                  accept=".csv,.xlsx"
                  onChange={(e) => handleFileUpload('external', e)}
                  className="max-w-xs mx-auto"
                />
                {externalFile && (
                  <div className="mt-3 flex items-center justify-center text-sm text-emerald-600">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    File uploaded
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-center">
            <Button
              size="lg"
              disabled={!internalFile || !externalFile || loading}
              onClick={runReconciliation}
              className="bg-blue-900 hover:bg-blue-800 text-white"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 mr-2" />
                  Run Reconciliation
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results Display */}
      {result && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Internal Trades</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {result.reconciliation_summary.total_internal_trades.toLocaleString()}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">External Confirmations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {result.reconciliation_summary.total_external_confirmations.toLocaleString()}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Matched</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-600">
                  {result.reconciliation_summary.matched_trades.toLocaleString()}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Unmatched</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600">
                  {result.reconciliation_summary.unmatched_trades.toLocaleString()}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Breaks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {result.reconciliation_summary.breaks_identified.toLocaleString()}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Break Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-gray-900">Break Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="critical">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="critical">
                    Critical ({result.break_analysis.critical_breaks.length})
                  </TabsTrigger>
                  <TabsTrigger value="high">
                    High ({result.break_analysis.high_priority_breaks.length})
                  </TabsTrigger>
                  <TabsTrigger value="medium">
                    Medium ({result.break_analysis.medium_priority_breaks.length})
                  </TabsTrigger>
                  <TabsTrigger value="low">
                    Low ({result.break_analysis.low_priority_breaks.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="critical" className="space-y-3 mt-4">
                  {result.break_analysis.critical_breaks.map((item, idx) => (
                    <div key={idx} className="p-4 bg-red-50 rounded-lg border border-red-200">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-semibold text-gray-900">{item.exception_group}</h4>
                        {item.count && (
                          <Badge className="bg-red-600 text-white">{item.count} issues</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-700">{item.description}</p>
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="high" className="space-y-3 mt-4">
                  {result.break_analysis.high_priority_breaks.map((item, idx) => (
                    <div key={idx} className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-semibold text-gray-900">{item.exception_group}</h4>
                        {item.count && (
                          <Badge className="bg-orange-600 text-white">{item.count} issues</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-700">{item.description}</p>
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="medium" className="space-y-3 mt-4">
                  {result.break_analysis.medium_priority_breaks.map((item, idx) => (
                    <div key={idx} className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-semibold text-gray-900">{item.exception_group}</h4>
                        {item.count && (
                          <Badge className="bg-amber-600 text-white">{item.count} issues</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-700">{item.description}</p>
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="low" className="space-y-3 mt-4">
                  {result.break_analysis.low_priority_breaks.map((item, idx) => (
                    <div key={idx} className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-semibold text-gray-900">{item.exception_group}</h4>
                        {item.count && (
                          <Badge className="bg-emerald-600 text-white">{item.count} issues</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-700">{item.description}</p>
                    </div>
                  ))}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-gray-900">Exception Recommendations</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {result.exception_recommendations.map((rec, idx) => (
                  <li key={idx} className="flex items-start text-gray-700">
                    <ChevronRight className="w-5 h-5 mr-2 text-blue-600 flex-shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Compliance Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg text-gray-900">Data Quality Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">{result.data_quality_summary}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg text-gray-900">Compliance Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-start">
                  <AlertTriangle className="w-5 h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
                  <p className="text-gray-700">{result.compliance_status}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

// Exceptions Screen Component
function ExceptionsScreen() {
  const [searchTerm, setSearchTerm] = useState('')
  const [severityFilter, setSeverityFilter] = useState<string>('all')
  const [selectedException, setSelectedException] = useState<typeof SAMPLE_EXCEPTIONS[0] | null>(null)

  const filteredExceptions = SAMPLE_EXCEPTIONS.filter(ex => {
    const matchesSearch = ex.tradeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ex.counterparty.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesSeverity = severityFilter === 'all' || ex.severity === severityFilter
    return matchesSearch && matchesSeverity
  })

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search by Trade ID or Counterparty..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-full md:w-48">
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Exceptions Table */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg text-gray-900">Exceptions ({filteredExceptions.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Trade ID</TableHead>
                  <TableHead>Counterparty</TableHead>
                  <TableHead>Break Type</TableHead>
                  <TableHead>Variance</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredExceptions.map((exception) => (
                  <TableRow
                    key={exception.id}
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => setSelectedException(exception)}
                  >
                    <TableCell className="font-medium text-gray-900">{exception.tradeId}</TableCell>
                    <TableCell className="text-gray-700">{exception.counterparty}</TableCell>
                    <TableCell className="text-gray-700">{exception.breakType}</TableCell>
                    <TableCell className="text-gray-700">
                      {exception.variance > 0 ? `$${exception.variance.toFixed(2)}` : '-'}
                    </TableCell>
                    <TableCell>
                      <SeverityBadge severity={exception.severity} />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedException(exception)
                        }}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Detail Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-gray-900">Exception Details</CardTitle>
          </CardHeader>
          <CardContent>
            {selectedException ? (
              <div className="space-y-4">
                <div>
                  <Label className="text-gray-600 text-sm">Trade ID</Label>
                  <p className="font-semibold text-gray-900">{selectedException.tradeId}</p>
                </div>

                <Separator />

                <div>
                  <Label className="text-gray-600 text-sm">Counterparty</Label>
                  <p className="font-semibold text-gray-900">{selectedException.counterparty}</p>
                </div>

                <Separator />

                <div>
                  <Label className="text-gray-600 text-sm">Break Type</Label>
                  <p className="font-semibold text-gray-900">{selectedException.breakType}</p>
                </div>

                <Separator />

                <div>
                  <Label className="text-gray-600 text-sm">Severity</Label>
                  <div className="mt-1">
                    <SeverityBadge severity={selectedException.severity} />
                  </div>
                </div>

                <Separator />

                <div>
                  <Label className="text-gray-600 text-sm">Variance Amount</Label>
                  <p className="font-semibold text-gray-900">
                    {selectedException.variance > 0 ? `$${selectedException.variance.toFixed(2)}` : 'N/A'}
                  </p>
                </div>

                <Separator />

                <div className="space-y-2 pt-2">
                  <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Accept Match
                  </Button>
                  <Button className="w-full bg-red-600 hover:bg-red-700 text-white">
                    <XCircle className="w-4 h-4 mr-2" />
                    Confirm Break
                  </Button>
                  <Button className="w-full bg-amber-600 hover:bg-amber-700 text-white">
                    <AlertCircle className="w-4 h-4 mr-2" />
                    Escalate
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>Select an exception to view details</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// Reports Screen Component
function ReportsScreen() {
  const [reportType, setReportType] = useState('reconciliation_audit')
  const [dateFrom, setDateFrom] = useState('2026-01-01')
  const [dateTo, setDateTo] = useState('2026-01-13')
  const [loading, setLoading] = useState(false)
  const [report, setReport] = useState<AuditReportResult | null>(null)

  const generateReport = async () => {
    setLoading(true)
    try {
      const message = `Generate audit report for reconciliation run on ${dateTo}: Total trades: 2847, Matched: 2789, Breaks: 58 (Critical: 3, High: 12, Medium: 28, Low: 15). Include break summaries, resolution actions, and audit trail.`

      const response = await callAIAgent(
        message,
        AGENT_IDS.audit_report_agent,
        { user_id: 'user_reconciliation_analyst' }
      )

      if (response.success && response.response.status === 'success') {
        setReport(response.response.result as AuditReportResult)
      }
    } catch (error) {
      console.error('Report generation error:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Report Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl text-gray-900">Generate Report</CardTitle>
          <CardDescription>Configure and generate reconciliation reports</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label className="text-gray-900">Report Type</Label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="reconciliation_audit">Reconciliation Audit Report</SelectItem>
                  <SelectItem value="exception_summary">Exception Summary Report</SelectItem>
                  <SelectItem value="compliance_report">Compliance Report</SelectItem>
                  <SelectItem value="performance_metrics">Performance Metrics Report</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-900">Date From</Label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-gray-900">Date To</Label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                onClick={generateReport}
                disabled={loading}
                className="bg-blue-900 hover:bg-blue-800 text-white"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 mr-2" />
                    Generate Report
                  </>
                )}
              </Button>

              {report && (
                <>
                  <Button variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Download PDF
                  </Button>
                  <Button variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Download Excel
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Preview */}
      {report && (
        <div className="space-y-6">
          {/* Executive Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-gray-900">Executive Summary</CardTitle>
              <CardDescription>Report ID: {report.report_id}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Total Trades</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {report.executive_summary.total_trades_processed.toLocaleString()}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Total Breaks</p>
                  <p className="text-2xl font-bold text-amber-600">
                    {report.executive_summary.total_breaks_identified}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Critical Issues</p>
                  <p className="text-2xl font-bold text-red-600">
                    {report.executive_summary.critical_issues}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Compliance Status</p>
                  <Badge className="mt-1 bg-amber-500 text-white">
                    {report.executive_summary.compliance_status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Break Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-gray-900">Break Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* By Severity */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">By Severity</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-gray-600">Critical</p>
                      <p className="text-xl font-bold text-red-600">{report.break_summary.by_severity.critical}</p>
                    </div>
                    <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                      <p className="text-sm text-gray-600">High</p>
                      <p className="text-xl font-bold text-orange-600">{report.break_summary.by_severity.high}</p>
                    </div>
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                      <p className="text-sm text-gray-600">Medium</p>
                      <p className="text-xl font-bold text-amber-600">{report.break_summary.by_severity.medium}</p>
                    </div>
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                      <p className="text-sm text-gray-600">Low</p>
                      <p className="text-xl font-bold text-emerald-600">{report.break_summary.by_severity.low}</p>
                    </div>
                  </div>
                </div>

                {/* By Type */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">By Type</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>Count</TableHead>
                        <TableHead>Severity</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.break_summary.by_type.map((item, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium text-gray-900">{item.type}</TableCell>
                          <TableCell className="text-gray-700">{item.count}</TableCell>
                          <TableCell>
                            <Badge className={
                              item.severity === 'critical' ? 'bg-red-500 text-white' :
                              item.severity === 'high' ? 'bg-orange-500 text-white' :
                              item.severity === 'medium' ? 'bg-amber-500 text-white' :
                              item.severity === 'low' ? 'bg-emerald-500 text-white' :
                              'bg-gray-500 text-white'
                            }>
                              {item.severity}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Resolution Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-gray-900">Resolution Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {report.resolution_actions.map((action, idx) => (
                  <div key={idx} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-gray-900">{action.issue}</h4>
                      <Badge className={
                        action.severity === 'critical' ? 'bg-red-500 text-white' :
                        action.severity === 'high' ? 'bg-orange-500 text-white' :
                        action.severity === 'medium' ? 'bg-amber-500 text-white' :
                        'bg-emerald-500 text-white'
                      }>
                        {action.severity}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-700">{action.action}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Audit Trail */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-gray-900">Audit Trail</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px]">
                <div className="space-y-3">
                  {report.audit_trail.map((entry, idx) => (
                    <div key={idx} className="flex items-start gap-3 pb-3 border-b border-gray-200 last:border-0">
                      <Clock className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-gray-900">{entry.user}</span>
                          <span className="text-xs text-gray-500">
                            {new Date(entry.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700">{entry.action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Compliance Notes & Recommendations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg text-gray-900">Compliance Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">{report.compliance_notes}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg text-gray-900">Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {report.recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start text-gray-700">
                      <ChevronRight className="w-5 h-5 mr-2 text-blue-600 flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{rec}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

// Main Application Component
export default function Home() {
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('dashboard')

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="flex">
        {/* Left Sidebar Navigation */}
        <aside className="w-64 bg-blue-900 text-white min-h-screen p-4">
          <div className="mb-8">
            <h1 className="text-xl font-bold">Trade Reconciliation Hub</h1>
            <p className="text-sm text-blue-200 mt-1">Financial Operations</p>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => setActiveScreen('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                activeScreen === 'dashboard'
                  ? 'bg-blue-800 text-white'
                  : 'text-blue-100 hover:bg-blue-800'
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => setActiveScreen('reconciliation')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                activeScreen === 'reconciliation'
                  ? 'bg-blue-800 text-white'
                  : 'text-blue-100 hover:bg-blue-800'
              }`}
            >
              <Upload className="w-5 h-5" />
              <span>New Reconciliation</span>
            </button>

            <button
              onClick={() => setActiveScreen('exceptions')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                activeScreen === 'exceptions'
                  ? 'bg-blue-800 text-white'
                  : 'text-blue-100 hover:bg-blue-800'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
              <span>Exceptions</span>
            </button>

            <button
              onClick={() => setActiveScreen('reports')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                activeScreen === 'reports'
                  ? 'bg-blue-800 text-white'
                  : 'text-blue-100 hover:bg-blue-800'
              }`}
            >
              <FileText className="w-5 h-5" />
              <span>Reports</span>
            </button>
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-8">
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-gray-900">
              {activeScreen === 'dashboard' && 'Dashboard'}
              {activeScreen === 'reconciliation' && 'New Reconciliation'}
              {activeScreen === 'exceptions' && 'Exceptions Management'}
              {activeScreen === 'reports' && 'Reports'}
            </h2>
            <p className="text-gray-600 mt-1">
              {activeScreen === 'dashboard' && 'Overview of reconciliation activities'}
              {activeScreen === 'reconciliation' && 'Upload and process trade files'}
              {activeScreen === 'exceptions' && 'Review and manage trade breaks'}
              {activeScreen === 'reports' && 'Generate and download audit reports'}
            </p>
          </div>

          {activeScreen === 'dashboard' && <DashboardScreen onNavigate={setActiveScreen} />}
          {activeScreen === 'reconciliation' && <ReconciliationScreen />}
          {activeScreen === 'exceptions' && <ExceptionsScreen />}
          {activeScreen === 'reports' && <ReportsScreen />}
        </main>
      </div>
    </div>
  )
}
