package online.knowledgedaily4u.leanplate.preview;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LeanPlateStepsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
