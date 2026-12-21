package main

import (
	"bytes"
	"context"
	"encoding/base64"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"runtime"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"
	"github.com/coder/websocket/wsjson"
)

func TestLocalRequestStreamsBeforeOriginCompletes(t *testing.T) {
	release := make(chan struct{})
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("content-type", "text/event-stream")
		_, _ = w.Write([]byte("data: one\n\n"))
		w.(http.Flusher).Flush()
		<-release
		_, _ = w.Write([]byte("data: two\n\n"))
	}))
	defer server.Close()

	parsed, err := url.Parse(server.URL)
	if err != nil {
		t.Fatal(err)
	}
	host, portValue, err := net.SplitHostPort(parsed.Host)
	if err != nil {
		t.Fatal(err)
	}
	port, err := strconv.Atoi(portValue)
	if err != nil {
		t.Fatal(err)
	}

	chunks := make(chan string, 2)
	done := make(chan error, 1)
	go func() {
		_, _, requestErr := localRequest(context.Background(), host, port, "GET", "/", nil, "",
			func(status int, headers map[string]string) error {
				if status != http.StatusOK || headers["Content-Type"] != "text/event-stream" {
					return fmt.Errorf("unexpected response start: status=%d headers=%v", status, headers)
				}
				return nil
			},
			func(body string) error {
				raw, decodeErr := base64.StdEncoding.DecodeString(body)
				if decodeErr == nil {
					chunks <- string(raw)
				}
				return decodeErr
			},
		)
		done <- requestErr
	}()

	select {
	case chunk := <-chunks:
		if chunk != "data: one\n\n" {
			close(release)
			t.Fatalf("unexpected first chunk %q", chunk)
		}
	case <-time.After(time.Second):
		close(release)
		t.Fatal("first SSE chunk was buffered until response completion")
	}
	close(release)
	if err := <-done; err != nil {
		t.Fatal(err)
	}
}

func TestTunnelLargePOSTKeepsConnection(t *testing.T) {
	ctx, cancel := context.WithTimeout(t.Context(), 10*time.Second)
	defer cancel()

	body := bytes.Repeat([]byte{0, 1, 0xfe, 0xff}, 2*1024*1024/4)
	requests := []struct {
		method, path, header string
		body                 []byte
	}{
		{"POST", "/64k", "", body[:64*1024]},
		{"POST", "/2m", strings.Repeat("h", 31*1024), body},
		{"GET", "/after", "", nil},
	}
	mux := http.NewServeMux()
	for _, req := range requests {
		mux.HandleFunc(req.method+" "+req.path, func(w http.ResponseWriter, r *http.Request) {
			data, err := io.ReadAll(r.Body)
			if err != nil || !bytes.Equal(data, req.body) || r.Header.Get("X-Test") != req.header {
				t.Errorf("%s received %d body bytes and %d header bytes: %v", req.path, len(data), len(r.Header.Get("X-Test")), err)
			}
			w.WriteHeader(http.StatusNoContent)
		})
	}
	origin := httptest.NewServer(mux)
	defer origin.Close()

	accepted := make(chan *websocket.Conn, 1)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		conn, err := websocket.Accept(w, r, nil)
		if err != nil {
			t.Error(err)
			return
		}
		accepted <- conn
	}))
	defer server.Close()

	addr := origin.Listener.Addr().(*net.TCPAddr)
	done := make(chan struct{})
	go func() {
		defer close(done)
		connectTunnel(ctx, "ws"+strings.TrimPrefix(server.URL, "http"), server.URL, tunnelConfig{Host: addr.IP.String(), Port: addr.Port})
	}()
	var conn *websocket.Conn
	select {
	case conn = <-accepted:
	case <-done:
		t.Fatal("tunnel exited before connecting")
	case <-ctx.Done():
		t.Fatal(ctx.Err())
	}
	defer conn.CloseNow()

	for _, request := range requests {
		req := frame{
			Type: "request.start", RequestID: request.path, Method: request.method, Path: request.path,
			Headers: map[string]string{"X-Test": request.header}, Body: base64.StdEncoding.EncodeToString(request.body),
		}
		if err := wsjson.Write(ctx, conn, req); err != nil {
			t.Fatalf("sending %s: %v", req.Path, err)
		}
		for _, want := range []string{"response.start", "response.end"} {
			var reply frame
			if err := wsjson.Read(ctx, conn, &reply); err != nil {
				t.Fatalf("%s waiting for %s: %v", req.Path, want, err)
			}
			if reply.RequestID != req.RequestID || reply.Type != want || (want == "response.start" && reply.Status != http.StatusNoContent) {
				t.Fatalf("%s expected %s, got %+v", req.Path, want, reply)
			}
		}
	}
	_ = conn.Close(websocket.StatusNormalClosure, "")
	<-done
}

func TestViteHMRWebSocketProtocol(t *testing.T) {
	release := make(chan struct{})
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if got := r.Header.Get("Sec-WebSocket-Protocol"); got != "vite-hmr" {
			t.Errorf("Sec-WebSocket-Protocol = %q, want vite-hmr", got)
		}
		conn, err := websocket.Accept(w, r, &websocket.AcceptOptions{Subprotocols: []string{"vite-hmr"}})
		if err != nil {
			t.Error(err)
			return
		}
		defer conn.Close(websocket.StatusNormalClosure, "")
		<-release
	}))
	defer server.Close()
	defer close(release)

	parsed, err := url.Parse(server.URL)
	if err != nil {
		t.Fatal(err)
	}
	host, portValue, err := net.SplitHostPort(parsed.Host)
	if err != nil {
		t.Fatal(err)
	}
	port, err := strconv.Atoi(portValue)
	if err != nil {
		t.Fatal(err)
	}

	conn, err := dialOriginWS(t.Context(), tunnelConfig{Host: host, Port: port}, frame{Path: "/", Protocol: "vite-hmr"})
	if err != nil {
		t.Fatal(err)
	}
	if got := conn.Subprotocol(); got != "vite-hmr" {
		t.Errorf("negotiated protocol = %q, want vite-hmr", got)
	}
	_ = conn.Close(websocket.StatusNormalClosure, "")
}

func TestUpOptionsSelectPrefixAndProcesses(t *testing.T) {
	tunnels := []tunnelConfig{{Prefix: "api"}, {Prefix: "web"}}

	opts, err := parseUpOptions([]string{"web"})
	if err != nil {
		t.Fatal(err)
	}
	selected, err := selectUpEntries(tunnels, opts)
	if err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(selected, []int{1}) {
		t.Fatalf("selected %v, want [1]", selected)
	}

	opts, err = parseUpOptions([]string{"--proc"})
	if err != nil {
		t.Fatal(err)
	}
	selected, err = selectUpEntries(tunnels, opts)
	if err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(selected, []int{0, 1}) {
		t.Fatalf("selected %v, want [0 1]", selected)
	}
	if _, err := selectUpEntries(tunnels[:1], opts); err == nil {
		t.Fatal("--proc accepted fewer than two tunnels")
	}

	opts, err = parseUpOptions([]string{"--entry=1"})
	if err != nil {
		t.Fatal(err)
	}
	selected, err = selectUpEntries(tunnels, opts)
	if err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(selected, []int{1}) {
		t.Fatalf("selected %v, want [1]", selected)
	}
}

func TestSupervisorCloseStopsChild(t *testing.T) {
	parent, child := net.Pipe()
	stopped := make(chan struct{})
	go watchUpSupervisor(child, func() { close(stopped) })
	_ = parent.Close()

	select {
	case <-stopped:
	case <-time.After(time.Second):
		t.Fatal("child did not stop when its supervisor connection closed")
	}
}

func TestReauthPolicyClose(t *testing.T) {
	if !shouldReauthenticate(1008, "reauth required") {
		t.Fatal("reauth policy close was not recognized")
	}
	if shouldReauthenticate(1008, "tunnel expired") {
		t.Fatal("unrelated policy close triggered reauthentication")
	}
}

func TestParseProfileUpdate(t *testing.T) {
	validation, err := parseProfileUpdate([]string{"set", "validation", "ip"})
	if err != nil || validation.DefaultValidation == nil || *validation.DefaultValidation != "ip" {
		t.Fatalf("validation update = %#v, %v", validation, err)
	}
	ttl, err := parseProfileUpdate([]string{"set", "ttl", "168"})
	if err != nil || ttl.DefaultTunnelTTLHours == nil || *ttl.DefaultTunnelTTLHours != 168 {
		t.Fatalf("ttl update = %#v, %v", ttl, err)
	}
	for _, invalid := range [][]string{{"set", "validation", "other"}, {"set", "ttl", "169"}, {"set"}} {
		if _, err := parseProfileUpdate(invalid); err == nil {
			t.Fatalf("accepted invalid profile update %v", invalid)
		}
	}
}

func TestInstallDownloadedUpdateRejectsWrongVersion(t *testing.T) {
	dir := t.TempDir()
	source := filepath.Join(dir, "candidate.go")
	if err := os.WriteFile(source, []byte("package main\nimport \"fmt\"\nfunc main() { fmt.Println(\"v9.9.8\") }\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	ext := ""
	if runtime.GOOS == "windows" {
		ext = ".exe"
	}
	candidate := filepath.Join(dir, "candidate"+ext)
	if output, err := exec.Command("go", "build", "-o", candidate, source).CombinedOutput(); err != nil {
		t.Fatalf("build candidate: %v\n%s", err, output)
	}
	target := filepath.Join(dir, "btunnel"+ext)
	if err := os.WriteFile(target, []byte("old CLI"), 0o755); err != nil {
		t.Fatal(err)
	}

	err := installDownloadedUpdate(target, candidate, "9.9.9")
	if err == nil || !strings.Contains(err.Error(), "installed CLI reports v9.9.8, expected v9.9.9") {
		t.Fatalf("unexpected verification result: %v", err)
	}
	if restored, err := os.ReadFile(target); err != nil || string(restored) != "old CLI" {
		t.Fatalf("original CLI was not restored: %q, %v", restored, err)
	}
}
