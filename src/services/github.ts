import { Octokit } from "@octokit/rest";
import { GeneratedFile } from "../types.js";

let client: Octokit;

function getClient(): Octokit {
  if (!client) {
    const token = process.env.GITHUB_TOKEN;
    if (!token) throw new Error("GITHUB_TOKEN is not set in environment");
    client = new Octokit({ auth: token });
  }
  return client;
}

function parseRepo(repo: string): { owner: string; repo: string } {
  const [owner, name] = repo.split("/");
  if (!owner || !name) {
    throw new Error(`Invalid repo format "${repo}". Expected "owner/repo".`);
  }
  return { owner, repo: name };
}

export async function createBranchAndCommit(
  repoFullName: string,
  branchName: string,
  files: GeneratedFile[],
  commitMessage: string
): Promise<string> {
  const octokit = getClient();
  const { owner, repo } = parseRepo(repoFullName);

  // 1. Get the default branch's latest commit SHA
  const { data: refData } = await octokit.git.getRef({
    owner,
    repo,
    ref: "heads/main",
  }).catch(async () => {
    // Fallback to master if main doesn't exist
    return octokit.git.getRef({ owner, repo, ref: "heads/master" });
  });

  const baseSha = refData.object.sha;

  // 2. Get the base tree
  const { data: baseCommit } = await octokit.git.getCommit({
    owner,
    repo,
    commit_sha: baseSha,
  });

  // 3. Create blobs for each file
  const treeItems = await Promise.all(
    files.map(async (file) => {
      const { data: blob } = await octokit.git.createBlob({
        owner,
        repo,
        content: Buffer.from(file.content).toString("base64"),
        encoding: "base64",
      });

      return {
        path: file.path,
        mode: "100644" as const,
        type: "blob" as const,
        sha: blob.sha,
      };
    })
  );

  // 4. Create a new tree
  const { data: newTree } = await octokit.git.createTree({
    owner,
    repo,
    base_tree: baseCommit.tree.sha,
    tree: treeItems,
  });

  // 5. Create a new commit
  const { data: newCommit } = await octokit.git.createCommit({
    owner,
    repo,
    message: commitMessage,
    tree: newTree.sha,
    parents: [baseSha],
  });

  // 6. Create the branch pointing to the new commit
  await octokit.git.createRef({
    owner,
    repo,
    ref: `refs/heads/${branchName}`,
    sha: newCommit.sha,
  });

  return newCommit.sha;
}

export async function createPullRequest(
  repoFullName: string,
  branchName: string,
  title: string,
  body: string
): Promise<string> {
  const octokit = getClient();
  const { owner, repo } = parseRepo(repoFullName);

  // Determine default branch
  const { data: repoData } = await octokit.repos.get({ owner, repo });
  const baseBranch = repoData.default_branch;

  const { data: pr } = await octokit.pulls.create({
    owner,
    repo,
    title,
    body,
    head: branchName,
    base: baseBranch,
  });

  return pr.html_url;
}

export async function getRepoInfo(
  repoFullName: string
): Promise<{ defaultBranch: string; fullName: string }> {
  const octokit = getClient();
  const { owner, repo } = parseRepo(repoFullName);

  const { data } = await octokit.repos.get({ owner, repo });
  return {
    defaultBranch: data.default_branch,
    fullName: data.full_name,
  };
}
