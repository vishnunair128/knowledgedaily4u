package online.knowledgedaily4u.leanplate.preview;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;

public class StepsPrivacyActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView policy = new WebView(this);
        policy.loadUrl("file:///android_asset/public/steps-privacy.html");
        setContentView(policy);
    }
}
