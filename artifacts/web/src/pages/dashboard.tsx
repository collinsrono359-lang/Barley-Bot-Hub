import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useGetBotStatus, useGetDashboardSettings, useGetDashboardGroups, useUpdateDashboardSetting, useDashboardSend, useGetDashboardLeaderboard, useGetDashboardDeleted, useGetDashboardViewOnce, useGetDashboardScheduled } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Activity, Shield, Users, MessageSquare, Zap, LogOut, Terminal, Image as ImageIcon, Send, RefreshCw, Smartphone, Clock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { format } from "date-fns";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [sendTo, setSendTo] = useState("");
  const [sendText, setSendText] = useState("");

  const { data: status, isLoading: statusLoading } = useGetBotStatus({
    query: { refetchInterval: 5000 }
  });

  const { data: settings } = useGetDashboardSettings();
  const { data: groups } = useGetDashboardGroups();
  const { data: leaderboard } = useGetDashboardLeaderboard();
  const { data: deletedMsgs } = useGetDashboardDeleted();
  const { data: viewOnceMsgs } = useGetDashboardViewOnce();
  const { data: scheduledMsgs } = useGetDashboardScheduled();

  const updateSetting = useUpdateDashboardSetting();
  const sendMessage = useDashboardSend();

  const handleToggle = (key: string, value: boolean) => {
    updateSetting.mutate({ data: { key, value } }, {
      onSuccess: () => {
        toast.success(`Setting ${key} updated`);
      }
    });
  };

  const handleSend = () => {
    if (!sendTo || !sendText) return;
    sendMessage.mutate({ data: { to: sendTo, text: sendText } }, {
      onSuccess: () => {
        toast.success("Message sent");
        setSendText("");
      },
      onError: () => toast.error("Failed to send message")
    });
  };

  if (statusLoading || !status) {
    return (
      <div className="min-h-screen bg-background text-foreground p-8 flex flex-col gap-6">
        <div className="h-16 flex items-center justify-between">
          <Skeleton className="w-48 h-8" />
          <Skeleton className="w-32 h-10" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-10">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${status.connected ? 'bg-primary shadow-[0_0_10px_var(--color-primary)]' : 'bg-destructive shadow-[0_0_10px_var(--color-destructive)]'} animate-pulse`} />
            <h1 className="text-xl font-bold tracking-tight">SlayerBot <span className="text-muted-foreground text-sm font-mono ml-2">{status.version}</span></h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm font-mono text-muted-foreground">{user?.email}</span>
            <Button variant="outline" size="sm" onClick={logout} className="border-border hover:bg-destructive hover:text-destructive-foreground">
              <LogOut className="w-4 h-4 mr-2" /> Disconnect
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {!status.connected ? (
          <div className="max-w-md mx-auto bg-card border border-card-border p-8 rounded-2xl shadow-xl text-center space-y-6">
            <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto mb-4">
              <Smartphone className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold">Bot Offline</h2>
            <p className="text-muted-foreground">Scan the QR code with WhatsApp to connect.</p>
            {status.qrCode ? (
              <div className="bg-white p-4 rounded-xl inline-block mx-auto">
                <img src={status.qrCode} alt="QR Code" className="w-64 h-64" />
              </div>
            ) : (
              <div className="w-64 h-64 border-2 border-dashed border-border rounded-xl flex items-center justify-center mx-auto text-muted-foreground">
                <RefreshCw className="w-8 h-8 animate-spin" />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-card border border-card-border p-6 rounded-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Activity className="w-16 h-16 text-primary" />
                </div>
                <p className="text-sm text-muted-foreground mb-1">Messages Today</p>
                <p className="text-3xl font-mono text-primary font-bold">{status.today.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground mt-2">Total: {status.total.toLocaleString()}</p>
              </div>
              <div className="bg-card border border-card-border p-6 rounded-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Users className="w-16 h-16 text-secondary" />
                </div>
                <p className="text-sm text-muted-foreground mb-1">Active Groups</p>
                <p className="text-3xl font-mono text-secondary font-bold">{status.groupCount}</p>
                <p className="text-xs text-muted-foreground mt-2">{status.userCount.toLocaleString()} tracked users</p>
              </div>
              <div className="bg-card border border-card-border p-6 rounded-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Terminal className="w-16 h-16 text-accent" />
                </div>
                <p className="text-sm text-muted-foreground mb-1">Commands Run</p>
                <p className="text-3xl font-mono text-accent font-bold">{status.commands.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground mt-2">Prefix: <span className="bg-accent/20 text-accent px-1 rounded">{status.prefix}</span></p>
              </div>
              <div className="bg-card border border-card-border p-6 rounded-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Zap className="w-16 h-16 text-chart-4" />
                </div>
                <p className="text-sm text-muted-foreground mb-1">Uptime</p>
                <p className="text-3xl font-mono text-chart-4 font-bold">{(status.uptime / 3600).toFixed(1)}h</p>
                <p className="text-xs text-muted-foreground mt-2">{status.phone}</p>
              </div>
            </div>

            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="bg-card border border-border h-12 w-full justify-start overflow-x-auto rounded-xl">
                <TabsTrigger value="overview" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg h-9">Overview</TabsTrigger>
                <TabsTrigger value="settings" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg h-9">Configuration</TabsTrigger>
                <TabsTrigger value="groups" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg h-9">Groups</TabsTrigger>
                <TabsTrigger value="logs" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg h-9">Logs</TabsTrigger>
                <TabsTrigger value="scheduled" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg h-9">Scheduled</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-6 mt-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-card border border-card-border rounded-xl p-6">
                    <h3 className="text-lg font-bold mb-4 flex items-center"><Send className="w-5 h-5 mr-2 text-primary" /> Direct Dispatch</h3>
                    <div className="space-y-4">
                      <div>
                        <Label>Target Number (with country code)</Label>
                        <Input value={sendTo} onChange={e => setSendTo(e.target.value)} placeholder="1234567890" className="mt-1 font-mono" />
                      </div>
                      <div>
                        <Label>Payload</Label>
                        <Input value={sendText} onChange={e => setSendText(e.target.value)} placeholder="Enter message payload..." className="mt-1" />
                      </div>
                      <Button onClick={handleSend} disabled={!sendTo || !sendText || sendMessage.isPending} className="w-full">
                        {sendMessage.isPending ? "Executing..." : "Execute Dispatch"}
                      </Button>
                    </div>
                  </div>

                  <div className="bg-card border border-card-border rounded-xl p-6">
                    <h3 className="text-lg font-bold mb-4 flex items-center"><Activity className="w-5 h-5 mr-2 text-secondary" /> Top Users</h3>
                    <div className="space-y-3">
                      {leaderboard?.slice(0, 5).map((entry) => (
                        <div key={entry.jid} className="flex items-center justify-between p-3 bg-background rounded-lg border border-border">
                          <div className="flex items-center gap-3">
                            <span className="font-bold font-mono text-muted-foreground w-6">#{entry.rank}</span>
                            <span className="font-medium truncate max-w-[150px]">{entry.name}</span>
                          </div>
                          <div className="flex items-center gap-4 text-sm font-mono">
                            <span className="text-secondary">Lvl {entry.level}</span>
                            <span>{entry.xp.toLocaleString()} XP</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="settings" className="mt-6">
                <div className="bg-card border border-card-border rounded-xl p-6">
                  <h3 className="text-lg font-bold mb-6 flex items-center"><Shield className="w-5 h-5 mr-2 text-primary" /> Security & Automation Rules</h3>
                  {settings ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="flex items-center justify-between p-4 bg-background rounded-lg border border-border">
                        <div>
                          <Label className="text-base">Anti-Call Protocol</Label>
                          <p className="text-sm text-muted-foreground">Automatically block incoming voice/video calls</p>
                        </div>
                        <Switch checked={settings.antiCall} onCheckedChange={(v) => handleToggle('antiCall', v)} />
                      </div>
                      <div className="flex items-center justify-between p-4 bg-background rounded-lg border border-border">
                        <div>
                          <Label className="text-base">Auto-Read Status</Label>
                          <p className="text-sm text-muted-foreground">Automatically view contact statuses</p>
                        </div>
                        <Switch checked={settings.autoViewStatus} onCheckedChange={(v) => handleToggle('autoViewStatus', v)} />
                      </div>
                      <div className="flex items-center justify-between p-4 bg-background rounded-lg border border-border">
                        <div>
                          <Label className="text-base">Auto-Like Status</Label>
                          <p className="text-sm text-muted-foreground">Automatically react to statuses</p>
                        </div>
                        <Switch checked={settings.autoLikeStatus} onCheckedChange={(v) => handleToggle('autoLikeStatus', v)} />
                      </div>
                      <div className="flex items-center justify-between p-4 bg-background rounded-lg border border-border">
                        <div>
                          <Label className="text-base">Global Auto-Reply</Label>
                          <p className="text-sm text-muted-foreground">AI responses when tagged</p>
                        </div>
                        <Switch checked={settings.autoReply} onCheckedChange={(v) => handleToggle('autoReply', v)} />
                      </div>
                    </div>
                  ) : <Skeleton className="h-64" />}
                </div>
              </TabsContent>

              <TabsContent value="groups" className="mt-6">
                <div className="bg-card border border-card-border rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-background/50 border-b border-border">
                        <th className="p-4 font-medium text-muted-foreground">Group Name</th>
                        <th className="p-4 font-medium text-muted-foreground w-32">Members</th>
                        <th className="p-4 font-medium text-muted-foreground w-32">Admins</th>
                        <th className="p-4 font-medium text-muted-foreground w-48">ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groups?.map((group) => (
                        <tr key={group.id} className="border-b border-border hover:bg-background/50 transition-colors">
                          <td className="p-4 font-medium">{group.name}</td>
                          <td className="p-4 font-mono">{group.members}</td>
                          <td className="p-4 font-mono">{group.admins}</td>
                          <td className="p-4 font-mono text-xs text-muted-foreground truncate max-w-[150px]">{group.id.split('@')[0]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </TabsContent>

              <TabsContent value="logs" className="mt-6 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-card border border-card-border rounded-xl p-6 h-[500px] flex flex-col">
                    <h3 className="text-lg font-bold mb-4 flex items-center text-destructive"><MessageSquare className="w-5 h-5 mr-2" /> Anti-Delete Log</h3>
                    <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                      {deletedMsgs?.length ? deletedMsgs.map((msg) => (
                        <div key={msg.id} className="p-3 bg-background rounded-lg border border-destructive/20 border-l-2 border-l-destructive">
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-medium text-sm">{msg.senderName}</span>
                            <span className="text-xs text-muted-foreground font-mono">{format(msg.deletedAt, 'HH:mm:ss')}</span>
                          </div>
                          <p className="text-sm break-words">{msg.text || `[Media: ${msg.mediaType}]`}</p>
                        </div>
                      )) : <p className="text-muted-foreground text-center py-8">No deleted messages intercepted</p>}
                    </div>
                  </div>

                  <div className="bg-card border border-card-border rounded-xl p-6 h-[500px] flex flex-col">
                    <h3 className="text-lg font-bold mb-4 flex items-center text-secondary"><ImageIcon className="w-5 h-5 mr-2" /> Anti-ViewOnce Log</h3>
                    <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                      {viewOnceMsgs?.length ? viewOnceMsgs.map((msg) => (
                        <div key={msg.id} className="p-3 bg-background rounded-lg border border-secondary/20 border-l-2 border-l-secondary">
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-medium text-sm">{msg.senderName}</span>
                            <span className="text-xs text-muted-foreground font-mono">{format(msg.timestamp, 'HH:mm:ss')}</span>
                          </div>
                          <p className="text-sm font-mono text-secondary">{msg.mediaType}</p>
                        </div>
                      )) : <p className="text-muted-foreground text-center py-8">No view-once media intercepted</p>}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="scheduled" className="mt-6">
                <div className="bg-card border border-card-border rounded-xl p-6">
                  <h3 className="text-lg font-bold mb-4 flex items-center text-chart-4"><Clock className="w-5 h-5 mr-2" /> Scheduled Messages</h3>
                  <div className="space-y-4">
                    {scheduledMsgs?.length ? scheduledMsgs.map((msg) => (
                      <div key={msg.id} className="p-4 bg-background rounded-lg border border-border flex flex-col sm:flex-row gap-4 justify-between">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm text-primary">{msg.to}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${msg.status === 'pending' ? 'bg-chart-4/20 text-chart-4' : msg.status === 'sent' ? 'bg-primary/20 text-primary' : 'bg-destructive/20 text-destructive'}`}>
                              {msg.status}
                            </span>
                          </div>
                          <p className="text-sm break-words">{msg.text}</p>
                        </div>
                        <div className="text-right text-xs text-muted-foreground font-mono self-end sm:self-auto shrink-0">
                          {format(msg.scheduledAt, 'MMM d, yyyy HH:mm')}
                        </div>
                      </div>
                    )) : <p className="text-muted-foreground text-center py-8">No messages currently scheduled</p>}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>
    </div>
  );
}
