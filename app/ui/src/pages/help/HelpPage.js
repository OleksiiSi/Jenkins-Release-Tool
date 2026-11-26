import { html } from 'htm/preact';
import { Page } from '@/commonComponents/Page.js';

// Static tutorial copy, edit the text in place. Written to the Google developer documentation style guide:
// second person, sentence-case headings, numbered steps, UI labels in bold exactly as they appear.
export function HelpPage() {
  return html`
    <${Page}>
      <div class="help-layout">
          <nav class="help-nav" aria-label="Help contents">
              <ul>
                  <li><a href="#help-setup">Set up Release Tool</a>
                      <ul>
                          <li><a href="#help-token">Get a Jenkins API token</a></li>
                          <li><a href="#help-settings">Enter your settings</a></li>
                      </ul>
                  </li>
                  <li><a href="#help-jobs">Add jobs and promotions</a>
                      <ul>
                          <li><a href="#help-add-jobs">Add jobs from Jenkins</a></li>
                          <li><a href="#help-jobs-list">Review and remove jobs</a></li>
                      </ul>
                  </li>
                  <li><a href="#help-run">Run builds and promotions</a>
                      <ul>
                          <li><a href="#help-tickets">Add tickets and run them</a></li>
                          <li><a href="#help-status">Follow a run on its ticket</a></li>
                          <li><a href="#help-during-run">Build and promotion flow</a></li>
                          <li><a href="#help-log">Follow the log</a></li>
                          <li><a href="#help-close">Close or exit the app</a></li>
                      </ul>
                  </li>
              </ul>
          </nav>

          <div class="help-content">
              <article class="help-inner">
                  <h2>Release Tool help</h2>
                  <p>Release Tool builds your Jenkins jobs for one or more tickets at once and promotes the builds to your test environments. This page explains how to set up the app, add your jobs and promotions, and run builds and promotions.</p>

                  <!-- ===== Set up Release Tool ===== -->
                  <h3 id="help-setup">Set up Release Tool</h3>
                  <p>Before your first run, connect Release Tool to Jenkins and, optionally, to Microsoft Teams. You need to do this only once.</p>

                  <h4 id="help-token">Get a Jenkins API token</h4>
                  <p>Release Tool signs in to Jenkins with your username and an API token instead of your password. To create a token, do the following:</p>
                  <ol>
                      <li>In your browser, sign in to Jenkins.</li>
                      <li>In the Jenkins page header, click your name.</li>
                      <li>On your user page, click <strong>Security</strong>. In older Jenkins versions, click <strong>Configure</strong> instead.</li>
                      <li>In the <strong>API Token</strong> section, click <strong>Add new Token</strong>.</li>
                      <li>Enter a name for the token, such as <code>Release Tool</code>, and then click <strong>Generate</strong>.</li>
                      <li>Copy the token. Jenkins shows the token only once. If you lose it, generate a new one.</li>
                  </ol>

                  <h4 id="help-settings">Enter your settings</h4>
                  <p>The <strong>Settings</strong> page has the following setup fields:</p>
                  <dl>
                      <dt>Base URL</dt>
                      <dd>The address of your Jenkins server, such as <code>https://jenkins.example.com</code>.</dd>
                      <dt>Username</dt>
                      <dd>The username that you sign in to Jenkins with, which might differ from the display name that Jenkins shows in its page header.</dd>
                      <dt>Jenkins API token</dt>
                      <dd>The token that you created in Jenkins, which Release Tool stores in Windows Credential Manager.</dd>
                      <dt>Poll interval (min)</dt>
                      <dd>How often, in minutes, Release Tool checks whether a build or promotion has finished.</dd>
                      <dt>Max retries</dt>
                      <dd>How many more times Release Tool tries a failed build or promotion, so <code>2</code> means up to three attempts in total.</dd>
                      <dt>MS Teams webhook URL</dt>
                      <dd>Optional: The Microsoft Teams Workflows webhook that gets a message for every finished build and promotion.</dd>
                  </dl>
                  <p>To enter your settings, do the following:</p>
                  <ol>
                      <li>In the title bar, click <strong>Settings</strong>.</li>
                      <li>Fill in the <strong>Base URL</strong>, <strong>Username</strong>, <strong>Poll interval (min)</strong>, and <strong>Max retries</strong> fields.</li>
                      <li>In the <strong>MS Teams webhook URL</strong> field, do one of the following:
                          <ul>
                              <li>To get Teams messages, replace the example address with your webhook URL.</li>
                              <li>If you don't use Teams, delete the example address so that the field is empty.</li>
                          </ul>
                      </li>
                      <li>Click <strong>Save</strong>. Release Tool applies your settings right away, without a restart.</li>
                      <li>If a token is already saved, click <strong>Change</strong>.</li>
                      <li>In the <strong>Jenkins API token</strong> field, paste your token, and then click <strong>Save token</strong>. Release Tool checks the token with Jenkins right away, and a banner shows whether Jenkins accepted it.</li>
                      <li>In the title bar, check the dots next to <strong>Jenkins</strong> and <strong>Teams</strong>. A green dot means that the connection works, and a red dot means that it failed.</li>
                  </ol>
                  <aside class="help-note"><strong>Note:</strong> If you leave the <strong>MS Teams webhook URL</strong> field empty, then the Teams dot stays red. This is expected, and your runs still work.</aside>
                  <p>Until you click <strong>Save</strong>, a banner and a dot next to <strong>Settings</strong> in the title bar remind you of your unsaved changes. Saving your settings or your token clears every ticket on the main screen, so if there are tickets, Release Tool asks you first. To go back to the factory settings, click <strong>Reset to defaults</strong>, and then click <strong>Reset</strong>.</p>
                  <p>While builds or promotions are running, the <strong>Settings</strong> page is locked. You can still read your settings, and you can change them again when the run finishes.</p>

                  <!-- ===== Add jobs and promotions ===== -->
                  <h3 id="help-jobs">Add jobs and promotions</h3>
                  <p>Release Tool can build only the jobs in the <strong>Jobs</strong> section of the <strong>Settings</strong> page, and promote a build only with the promotions that you add for its job. You add both from Jenkins, so their names and parameters always match Jenkins.</p>

                  <h4 id="help-add-jobs">Add jobs from Jenkins</h4>
                  <p>Before you add jobs, save your <strong>Base URL</strong>, <strong>Username</strong>, and API token. While a changed URL or username isn't saved yet, <strong>Add job or promotion</strong> isn't available. To add jobs, do the following:</p>
                  <ol>
                      <li>In the title bar, click <strong>Settings</strong>.</li>
                      <li>In the <strong>Jobs</strong> section, click <strong>Add job or promotion</strong>. The <strong>Add jobs and promotions from Jenkins</strong> window lists the jobs on your Jenkins server.</li>
                      <li>Optional: To find a job, type part of its name in the <strong>Search jobs</strong> field.</li>
                      <li>Do one of the following:
                          <ul>
                              <li>To add a job with all of its promotions, select the checkbox next to the job.</li>
                              <li>To add only some promotions of a job, click the job's name, and then select the promotions.</li>
                          </ul>
                      </li>
                      <li>Click <strong>Add selected</strong>.</li>
                      <li>Click <strong>Save</strong>.</li>
                  </ol>
                  <p>A job or promotion that's already in your list shows <strong>Already used</strong>. A job that shows <strong>No promotions</strong> can be built but not promoted. If a job has parameters that Release Tool doesn't support, the job lists them, and Jenkins uses their default values. If the jobs can't be loaded, the window says so: click <strong>Open the Log</strong> to see why, or click <strong>Refresh</strong> to try again.</p>

                  <h4 id="help-jobs-list">Review and remove jobs</h4>
                  <p>The <strong>Jobs</strong> section lists each job with its parameters and promotions. To see the default value and the options of a parameter, point to it.</p>
                  <ul>
                      <li>To remove a promotion, click the <strong>✕</strong> next to it.</li>
                      <li>To remove a job, click the <strong>✕</strong> at the end of its row, and then click <strong>Delete</strong>.</li>
                  </ul>
                  <p>Removals take effect when you click <strong>Save</strong>. To add a removed job or promotion back, use <strong>Add job or promotion</strong> again.</p>

                  <!-- ===== Run builds and promotions ===== -->
                  <h3 id="help-run">Run builds and promotions</h3>
                  <p>A ticket is one piece of work, such as a bug fix or a feature, that you want to build and promote. In one run, Release Tool builds the selected jobs of every ticket at the same time, and then promotes each successful build with its selected promotions.</p>

                  <h4 id="help-tickets">Add tickets and run them</h4>
                  <p>To start a run, do the following:</p>
                  <ol>
                      <li>On the main screen, click <strong>Add ticket</strong>.</li>
                      <li>In the ticket header, enter the ticket ID, such as <code>ID-001</code>. If you leave the ID empty, the ticket runs under the name that the field shows, such as <code>Ticket 2</code>.</li>
                      <li>In the <strong>1 · Jobs</strong> section, click the <strong>Search and add jobs</strong> field, and then select the jobs to build.</li>
                      <li>In the jobs grid, check the value of every parameter. The values start with the defaults from Jenkins.</li>
                      <li>In the <strong>2 · Promotions</strong> section, select the promotions for each job. To select or clear a promotion for every job at once, use the <strong>(all)</strong> row.</li>
                      <li>Optional: To add more tickets, repeat steps 1 through 5.</li>
                      <li>Click <strong>Run all</strong>.</li>
                  </ol>
                  <p>If two or more jobs of a ticket have the same parameter, such as <code>branch</code>, they can share one value. Next to the value of one job, click <strong>same for all</strong>, and the other jobs follow that value. To give each job its own value again, click <strong>same for all</strong> again. In both grids, <strong>n/a</strong> means that the job doesn't have that parameter or promotion.</p>
                  <p>To collapse or expand a ticket, click its header. To collapse or expand a section of a ticket, click the section title. To remove a ticket that hasn't run, in its header, click <strong>✕</strong>, and then click <strong>Remove</strong>.</p>
                  <p>Before the run starts, Release Tool checks the following:</p>
                  <ul>
                      <li>Every ticket has at least one job selected.</li>
                      <li>Your API token is saved.</li>
                      <li>Release Tool can connect to Jenkins.</li>
                  </ul>
                  <p>If a check fails, then a banner lists the problems. Fix them, and then click <strong>Run all</strong> again. If the banner says that the API token isn't set, click <strong>Open settings</strong> and follow the steps in the <a href="#help-settings">Enter your settings</a> section of this page.</p>
                  <p><strong>Run all</strong> counts only the new tickets, which haven't run yet, and it isn't available when there are none. You can add and run new tickets while other tickets are still running.</p>

                  <h4 id="help-status">Follow a run on its ticket</h4>
                  <p>When a run starts, its tickets stay on the main screen and become read-only. Their <strong>1 · Jobs</strong> and <strong>2 · Promotions</strong> sections collapse, and a <strong>3 · Status</strong> section shows every build and promotion. <strong>Running…</strong> appears next to <strong>Run all</strong>, and when every build and promotion has finished, it changes back to <strong>Ready to run</strong>.</p>
                  <p>The label in the ticket header, and the color of the ticket's left edge, show the state of the whole ticket:</p>
                  <dl>
                      <dt>Sent</dt>
                      <dd>Release Tool has started the run but hasn't heard back yet.</dd>
                      <dt>Running</dt>
                      <dd>At least one build or promotion is still in progress.</dd>
                      <dt>Done</dt>
                      <dd>Every build and promotion succeeded.</dd>
                      <dt>Failed</dt>
                      <dd>At least one build or promotion failed after all of its retries.</dd>
                  </dl>
                  <p>The <strong>3 · Status</strong> section has a row for each job, with its build and its promotions:</p>
                  <dl>
                      <dt>sent</dt>
                      <dd>The run has started, and Release Tool hasn't heard back yet.</dd>
                      <dt>waiting</dt>
                      <dd>The build or promotion hasn't started yet.</dd>
                      <dt>building, promoting</dt>
                      <dd>The build or promotion is in progress. If it shows <strong>attempt 2 of 3</strong>, then an earlier attempt failed and Release Tool is retrying.</dd>
                      <dt>✓</dt>
                      <dd>The build or promotion succeeded.</dd>
                      <dt>✗</dt>
                      <dd>The build or promotion failed after all of its retries. <strong>✗ failed</strong> without a build number means that Jenkins didn't start the build at all.</dd>
                      <dt>skipped</dt>
                      <dd>The build failed, so the promotion didn't run.</dd>
                      <dt>—</dt>
                      <dd>The job doesn't have this promotion selected.</dd>
                  </dl>
                  <p>To open a build in Jenkins, click its build number, such as <strong>#103</strong>. The build opens in your browser.</p>
                  <p>You can remove a ticket when its run has finished: in its header, click <strong>✕</strong>, and then click <strong>Remove</strong>. While the ticket runs, <strong>✕</strong> isn't available.</p>

                  <h4 id="help-during-run">Build and promotion flow</h4>
                  <p>For every selected job on every ticket, Release Tool does the following:</p>
                  <ol>
                      <li>Starts a Jenkins build with the parameter values from the ticket.</li>
                      <li>Checks the build status once per poll interval until the build finishes.</li>
                      <li>If the build fails, starts it again, up to the number of times in <strong>Max retries</strong>. If every attempt fails, then Release Tool sends a failure notification and doesn't promote the build.</li>
                      <li>If the build succeeds, sends a success notification and runs every selected promotion of the build at the same time.</li>
                      <li>Checks and retries each promotion the same way as the build, and sends a notification when the promotion succeeds or fails after all retries.</li>
                  </ol>
                  <p>Every notification appears as a Windows notification and, if you set a Teams webhook, as a Teams message. If you select no promotions for a job, then Release Tool builds the job but doesn't promote it. If a promotion has already run for a build, then Release Tool runs it again and adds a warning to the log.</p>

                  <h4 id="help-log">Follow the log</h4>
                  <p>For the details of a run, in the title bar, click <strong>Log</strong>. Each line shows the time, ticket ID, job name, build number, and stage, which is <code>Build</code> or <code>Promote</code>. For example:</p>
                  <pre class="help-example">[11-10-2026 14:05:12.345] [ID-001][UI - #103][Build] SUCCESS</pre>
                  <p>Success lines are green, failure lines are red, and warning lines are yellow. To empty the log, click <strong>Clear</strong>.</p>

                  <h4 id="help-close">Close or exit the app</h4>
                  <p>When you close the window, Release Tool keeps running in the notification area of the Windows taskbar, so it keeps tracking your builds and promotions. To open the window again, do the following:</p>
                  <ol>
                      <li>If you don't see the Release Tool icon in the notification area, click <strong>Show hidden icons</strong>.</li>
                      <li>Right-click the Release Tool icon, and then click <strong>Open</strong>.</li>
                  </ol>
                  <p>To close Release Tool completely, in the title bar or in the icon menu, click <strong>Exit</strong>. Release Tool then stops tracking running builds and promotions, and it doesn't start any promotions that are still waiting.</p>
              </article>
          </div>
      </div>
    <//>
  `;
}
