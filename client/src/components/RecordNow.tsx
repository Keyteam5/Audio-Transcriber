import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, Square, Loader2, Upload, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export function RecordNow() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [hospitalNumber, setHospitalNumber] = useState("");
  const [patientName, setPatientName] = useState("");
  const [dob, setDob] = useState("");
  
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const generateFileName = () => {
    const timestamp = format(new Date(), "yyyyMMdd_HHmmss");
    const parts = [timestamp];
    if (hospitalNumber.trim()) parts.push(hospitalNumber.trim());
    if (patientName.trim()) parts.push(patientName.trim().replace(/\s+/g, '_'));
    if (dob.trim()) parts.push(dob.trim().replace(/\//g, '-'));
    return parts.join('_') + '.wav';
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
      });
      
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/wav' });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      setRecordingTime(0);
      setAudioBlob(null);
      
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

      toast({ title: "Recording started" });
    } catch (error: any) {
      toast({ 
        title: "Microphone access denied", 
        description: "Please allow microphone access to record audio.",
        variant: "destructive" 
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      
      toast({ title: "Recording stopped" });
    }
  };

  const uploadRecording = async () => {
    if (!audioBlob) return;

    setIsUploading(true);
    
    try {
      const fileName = generateFileName();
      const file = new File([audioBlob], fileName, { type: 'audio/wav' });
      
      const formData = new FormData();
      formData.append('files', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      toast({ title: "Recording uploaded", description: "Transcription has started." });
      queryClient.invalidateQueries({ queryKey: ["/api/transcripts"] });
      
      setAudioBlob(null);
      setRecordingTime(0);
      setHospitalNumber("");
      setPatientName("");
      setDob("");
    } catch (error: any) {
      toast({ 
        title: "Upload failed", 
        description: error.message,
        variant: "destructive" 
      });
    } finally {
      setIsUploading(false);
    }
  };

  const discardRecording = () => {
    setAudioBlob(null);
    setRecordingTime(0);
    toast({ title: "Recording discarded" });
  };

  return (
    <Card className="border-2 border-dashed border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Mic className="w-5 h-5 text-primary" />
          Record Now
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="hospitalNumber">Hospital Number</Label>
            <Input
              id="hospitalNumber"
              placeholder="e.g., K1234567"
              value={hospitalNumber}
              onChange={(e) => setHospitalNumber(e.target.value)}
              disabled={isRecording}
              data-testid="input-hospital-number"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="patientName">Patient Name</Label>
            <Input
              id="patientName"
              placeholder="e.g., John Smith"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              disabled={isRecording}
              data-testid="input-patient-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dob">Date of Birth</Label>
            <Input
              id="dob"
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              disabled={isRecording}
              data-testid="input-dob"
            />
          </div>
        </div>

        <div className="flex flex-col items-center gap-4 py-4">
          {isRecording && (
            <div className="flex items-center gap-3 text-xl font-mono">
              <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
              <Clock className="w-5 h-5 text-muted-foreground" />
              <span data-testid="text-recording-time">{formatTime(recordingTime)}</span>
            </div>
          )}

          {audioBlob && !isRecording && (
            <div className="flex items-center gap-3 text-lg">
              <span className="text-muted-foreground">Recording ready:</span>
              <span className="font-mono font-semibold">{formatTime(recordingTime)}</span>
            </div>
          )}

          <div className="flex gap-3">
            {!isRecording && !audioBlob && (
              <Button 
                onClick={startRecording}
                size="lg"
                className="gap-2 bg-red-600 hover:bg-red-700"
                data-testid="button-start-recording"
              >
                <Mic className="w-5 h-5" />
                Start Recording
              </Button>
            )}

            {isRecording && (
              <Button 
                onClick={stopRecording}
                size="lg"
                variant="destructive"
                className="gap-2"
                data-testid="button-stop-recording"
              >
                <Square className="w-5 h-5" />
                Stop Recording
              </Button>
            )}

            {audioBlob && !isRecording && (
              <>
                <Button 
                  onClick={uploadRecording}
                  size="lg"
                  className="gap-2"
                  disabled={isUploading}
                  data-testid="button-upload-recording"
                >
                  {isUploading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5" />
                  )}
                  Upload & Transcribe
                </Button>
                <Button 
                  onClick={discardRecording}
                  size="lg"
                  variant="outline"
                  disabled={isUploading}
                  data-testid="button-discard-recording"
                >
                  Discard
                </Button>
              </>
            )}
          </div>

          {!isRecording && !audioBlob && (
            <p className="text-sm text-muted-foreground text-center max-w-md">
              Fill in the patient details above (optional), then click to start recording. 
              The filename will include the timestamp and any metadata you provide.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
